import { pingEndpoint } from "./pinger";
import db from "@/db";
import { endpoints, monitoringSessions } from "@/db/schema";
import { eq, and, isNull, gt } from "drizzle-orm";

// track active timers per endpoint
const timers = new Map<string, ReturnType<typeof setTimeout>>();

export function stopEndpointTimer(endpointId: string) {
  const t = timers.get(endpointId);
  if (t) {
    clearTimeout(t);
    timers.delete(endpointId);
  }
}

export function stopAllTimers() {
  timers.forEach((t) => clearTimeout(t));
  timers.clear();
}

async function scheduleEndpoint(endpoint: {
  id: string;
  url: string;
  degradedMs: number;
  timeoutMs: number;
  alertEmail: string | null;
  intervalMinutes: number;
  projectId: string;
}) {
  // check session is still active before each ping
  const [session] = await db
    .select()
    .from(monitoringSessions)
    .where(
      and(
        eq(monitoringSessions.projectId, endpoint.projectId),
        isNull(monitoringSessions.stoppedAt),
        gt(monitoringSessions.endsAt, new Date())
      )
    )
    .limit(1);

  if (!session) {
    stopEndpointTimer(endpoint.id);
    console.log(
      `[scheduler] session ended for endpoint ${endpoint.id} — stopping`
    );
    return;
  }

  console.log(`[scheduler] pinging ${endpoint.url}`);
  await pingEndpoint(endpoint);

  // schedule next ping
  const intervalMs = endpoint.intervalMinutes * 60 * 1000;
  const t = setTimeout(() => scheduleEndpoint(endpoint), intervalMs);
  timers.set(endpoint.id, t);
}

export async function startSessionScheduler(projectId: string) {
  // stop any existing timers for this project first
  const existing = await db
    .select()
    .from(endpoints)
    .where(eq(endpoints.projectId, projectId));

  existing.forEach((ep) => stopEndpointTimer(ep.id));

  // fetch active endpoints
  const activeEndpoints = await db
    .select()
    .from(endpoints)
    .where(
      and(eq(endpoints.projectId, projectId), eq(endpoints.isActive, true))
    );

  if (!activeEndpoints.length) {
    console.log(`[scheduler] no active endpoints for project ${projectId}`);
    return;
  }

  console.log(
    `[scheduler] starting ${activeEndpoints.length} endpoint(s) for project ${projectId}`
  );

  // ping immediately then schedule repeats
  for (const ep of activeEndpoints) {
    await pingEndpoint(ep);
    const intervalMs = ep.intervalMinutes * 60 * 1000;
    const t = setTimeout(() => scheduleEndpoint(ep), intervalMs);
    timers.set(ep.id, t);
  }
}

export async function stopSessionScheduler(projectId: string) {
  const projectEndpoints = await db
    .select()
    .from(endpoints)
    .where(eq(endpoints.projectId, projectId));

  projectEndpoints.forEach((ep) => stopEndpointTimer(ep.id));
  console.log(`[scheduler] stopped all timers for project ${projectId}`);
}
