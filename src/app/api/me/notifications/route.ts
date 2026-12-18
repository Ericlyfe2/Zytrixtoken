import { query } from "@/lib/server/db";
import { rateLimit, requireMember, route } from "@/lib/server/api";

export const dynamic = "force-dynamic";

export async function POST() {
  return route(async () => {
    const member = await requireMember();
    await rateLimit(`notif-read:${member.id}`, 60, 10);
    await query("update members set notif_read_at = now() where id = $1", [member.id]);
    return Response.json({ ok: true });
  });
}
