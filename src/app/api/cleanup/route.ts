import { NextRequest } from "next/server";
import db from "@/db";
import { pings } from "@/db/schema";
import { lt } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (secret !== process.env.CRON_SECRET) {
    return new Response("Unauthorized", { status: 401 });
  }

  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const result = await db
    .delete(pings)
    .where(lt(pings.pingedAt, cutoff))
    .returning({ id: pings.id });

  return Response.json({
    ok: true,
    deleted: result.length,
    cutoff: cutoff.toISOString(),
  });
}
