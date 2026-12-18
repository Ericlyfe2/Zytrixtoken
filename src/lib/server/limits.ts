import { query, queryOne } from "./db";

/**
 * Small server-side counters for things that must not be guessed or flooded:
 * PIN attempts, deposit submissions. They live in Postgres so every instance agrees.
 */

export async function countRecent(bucket: string, windowMinutes: number): Promise<number> {
  const row = await queryOne<{ count: string }>(
    `select count(*)::text as count from rate_events
      where bucket = $1 and created_at > now() - make_interval(mins => $2)`,
    [bucket, windowMinutes],
  );
  return Number(row?.count ?? 0);
}

/**
 * Counts one request in `bucket` and says whether it is allowed: at most `max`
 * allowed requests per `windowMinutes`. Refused requests are not counted, so the
 * window keeps sliding and a caller is let back in once it calms down.
 * Check and insert are one statement; a burst of parallel requests can still pass
 * the limit by a few, which is fine for flood protection.
 */
export async function takeSlot(bucket: string, max: number, windowMinutes: number): Promise<boolean> {
  const row = await queryOne<{ id: string }>(
    `insert into rate_events (bucket)
     select $1::text
      where (select count(*) from rate_events
              where bucket = $1::text and created_at > now() - make_interval(mins => $2::int)) < $3::int
     returning id::text`,
    [bucket, windowMinutes, max],
  );
  if (row && Math.random() < 0.02) {
    await query("delete from rate_events where created_at < now() - interval '1 day'");
  }
  return row !== null;
}

export async function recordEvent(bucket: string): Promise<void> {
  await query("insert into rate_events (bucket) values ($1)", [bucket]);
  // Keep the table small without a cron job.
  if (Math.random() < 0.05) {
    await query("delete from rate_events where created_at < now() - interval '1 day'");
  }
}
