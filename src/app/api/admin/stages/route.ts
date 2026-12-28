import { requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import { csvResponse } from "@/lib/server/csv";

export const dynamic = "force-dynamic";

interface StageCount {
  stage: number | null;
  count: string;
}

export async function GET(request: Request) {
  return route(async () => {
    await requireAdmin();

    const rows = await query<StageCount>(
      `select stage, count(*)::text as count from members group by stage order by stage nulls first`,
    );

    const counts: Record<string, number> = {};
    let total = 0;
    for (const row of rows) {
      const key = row.stage === null ? "null" : String(row.stage);
      const n = Number(row.count);
      counts[key] = n;
      total += n;
    }

    const url = new URL(request.url);
    if (url.searchParams.get("format") === "csv") {
      const names = ["Neutral", "In review", "Verified", "Trusted", "Approved", "VIP"];
      const keys = ["null", "0", "1", "2", "3", "4"];
      return csvResponse(
        "zytrixtoken-player-stages.csv",
        ["Stage", "Name", "Members", "% of base"],
        keys.map((k, i) => {
          const n = counts[k] ?? 0;
          return [k === "null" ? "Neutral" : `Stage ${k}`, names[i], String(n), total ? ((n / total) * 100).toFixed(1) + "%" : "0%"];
        }),
      );
    }

    return Response.json({ counts, total });
  });
}
