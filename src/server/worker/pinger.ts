import db from "@/db";
import { endpoints, pings, incidents, alertLogs } from "@/db/schema";
import { eq, isNull, and } from "drizzle-orm";

export async function pingEndpoint(endpoint: {
  id: string;
  url: string;
  degradedMs: number;
  timeoutMs: number;
  alertEmail: string | null;
}) {
  const start = Date.now();
  let statusCode: number | null = null;
  let latencyMs: number | null = null;
  let payloadBytes: number | null = null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), endpoint.timeoutMs);
    const res = await fetch(endpoint.url, { signal: controller.signal });
    clearTimeout(timer);
    latencyMs = Date.now() - start;
    statusCode = res.status;
    const body = await res.text();
    payloadBytes = new TextEncoder().encode(body).length;
  } catch {
    latencyMs = null;
    statusCode = null;
  }

  await db.insert(pings).values({
    endpointId: endpoint.id,
    statusCode,
    latencyMs,
    payloadBytes,
  });

  await db
    .update(endpoints)
    .set({ lastCheckedAt: new Date() })
    .where(eq(endpoints.id, endpoint.id));

  const isDown = !statusCode || statusCode >= 500;
  const isDegraded =
    !isDown && latencyMs !== null && latencyMs > endpoint.degradedMs;

  await handleIncident({ endpoint, isDown, isDegraded });
}

async function handleIncident(ctx: {
  endpoint: { id: string; alertEmail: string | null };
  isDown: boolean;
  isDegraded: boolean;
}) {
  const { endpoint, isDown, isDegraded } = ctx;

  const [openIncident] = await db
    .select()
    .from(incidents)
    .where(
      and(eq(incidents.endpointId, endpoint.id), isNull(incidents.resolvedAt))
    )
    .limit(1);

  if (isDown || isDegraded) {
    if (openIncident) return;

    const [incident] = await db
      .insert(incidents)
      .values({
        endpointId: endpoint.id,
        type: isDown ? "down" : "degraded",
      })
      .returning();

    console.log(
      `[alert] endpoint ${endpoint.id} is ${isDown ? "down" : "degraded"}`
    );

    await db.insert(alertLogs).values({
      endpointId: endpoint.id,
      incidentId: incident.id,
      type: isDown ? "down" : "degraded",
    });
  } else {
    if (!openIncident) return;

    await db
      .update(incidents)
      .set({ resolvedAt: new Date() })
      .where(eq(incidents.id, openIncident.id));

    console.log(`[alert] endpoint ${endpoint.id} recovered`);

    await db.insert(alertLogs).values({
      endpointId: endpoint.id,
      incidentId: openIncident.id,
      type: "recovery",
    });
  }
}
