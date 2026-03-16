import { notFound } from "next/navigation";
import db from "@/db";
import { projects, endpoints, pings, incidents } from "@/db/schema";
import { eq, desc, and, gte } from "drizzle-orm";
import { getHealthState } from "@/lib/health";
import { cn } from "@/lib/utils";

export default async function StatusPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  if (!project) notFound();

  const projectEndpoints = await db
    .select()
    .from(endpoints)
    .where(eq(endpoints.projectId, project.id))
    .orderBy(endpoints.createdAt);

  const endpointsWithData = await Promise.all(
    projectEndpoints.map(async (ep) => {
      const last10 = await db
        .select()
        .from(pings)
        .where(eq(pings.endpointId, ep.id))
        .orderBy(desc(pings.pingedAt))
        .limit(10);

      const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const allPings30d = await db
        .select()
        .from(pings)
        .where(and(eq(pings.endpointId, ep.id), gte(pings.pingedAt, since30d)));

      const uptime30d = allPings30d.length
        ? Math.round(
            (allPings30d.filter((p) => p.statusCode && p.statusCode < 500)
              .length /
              allPings30d.length) *
              1000
          ) / 10
        : null;

      const recentIncidents = await db
        .select()
        .from(incidents)
        .where(
          and(
            eq(incidents.endpointId, ep.id),
            gte(incidents.startedAt, since30d)
          )
        )
        .orderBy(desc(incidents.startedAt))
        .limit(5);

      const state = last10[0]
        ? getHealthState(
            last10[0].statusCode,
            last10[0].latencyMs,
            ep.degradedMs
          )
        : "down";

      return {
        ...ep,
        state,
        lastPing: last10[0] ?? null,
        last10: last10.reverse(),
        uptime30d,
        recentIncidents,
      };
    })
  );

  const overallState = endpointsWithData.some((e) => e.state === "down")
    ? "down"
    : endpointsWithData.some((e) => e.state === "degraded")
    ? "degraded"
    : "operational";

  const stateConfig = {
    operational: {
      label: "All systems operational",
      color: "text-emerald-500",
      bg: "bg-emerald-500/10 border-emerald-500/20",
    },
    degraded: {
      label: "Partial degradation",
      color: "text-yellow-500",
      bg: "bg-yellow-500/10 border-yellow-500/20",
    },
    down: {
      label: "Partial outage",
      color: "text-destructive",
      bg: "bg-destructive/10 border-destructive/20",
    },
  };

  const badgeClass = {
    healthy: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    degraded: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    down: "bg-destructive/10 text-destructive border-destructive/20",
  };

  const barH = {
    healthy: "h-full",
    degraded: "h-3/4",
    down: "h-1/3",
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-mono">
      {/* Topbar */}
      <div className="border-b px-6 py-4 flex items-center justify-between max-w-3xl mx-auto">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="text-sm font-bold tracking-widest uppercase">
            DevPulse
          </span>
        </div>
        <span className="text-[10px] text-muted-foreground tracking-wide">
          status.devpulse.dev/<span className="text-primary">{slug}</span>
        </span>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-10 flex flex-col gap-8">
        {/* Overall status */}
        <div
          className={cn(
            "border rounded-sm px-5 py-4 flex items-center gap-4",
            stateConfig[overallState].bg
          )}
        >
          <span
            className={cn(
              "w-3 h-3 rounded-full shrink-0",
              overallState === "operational"
                ? "bg-emerald-500"
                : overallState === "degraded"
                ? "bg-yellow-500"
                : "bg-destructive"
            )}
          />
          <div>
            <p
              className={cn(
                "text-sm font-bold",
                stateConfig[overallState].color
              )}
            >
              {stateConfig[overallState].label}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {endpointsWithData.length} endpoints monitored · last updated{" "}
              {new Date().toLocaleTimeString()}
            </p>
          </div>
        </div>

        {/* Endpoints */}
        <div className="flex flex-col gap-3">
          <p className="text-[10px] tracking-widest text-muted-foreground uppercase">
            Endpoints
          </p>
          {endpointsWithData.map((ep) => (
            <div
              key={ep.id}
              className="border rounded-sm bg-card overflow-hidden"
            >
              <div className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">{ep.name}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {ep.url}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {ep.lastPing?.latencyMs != null
                      ? `${ep.lastPing.latencyMs}ms`
                      : "—"}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {ep.uptime30d != null ? `${ep.uptime30d}% uptime` : "—"}
                  </span>
                  <span
                    className={cn(
                      "text-[10px] border rounded-sm px-1.5 py-0.5 capitalize",
                      badgeClass[ep.state]
                    )}
                  >
                    {ep.state}
                  </span>
                </div>
              </div>

              {/* Ping sparkline */}
              <div className="px-4 pb-3">
                <div className="flex items-end gap-px h-6 w-full">
                  {ep.last10.map((p, i) => {
                    const s = getHealthState(
                      p.statusCode,
                      p.latencyMs,
                      ep.degradedMs
                    );
                    const maxLat = Math.max(
                      ...ep.last10.map((x) => x.latencyMs ?? 0),
                      1
                    );
                    const h = p.latencyMs
                      ? Math.max(4, Math.round((p.latencyMs / maxLat) * 22))
                      : 4;
                    return (
                      <div
                        key={i}
                        style={{ height: `${h}px` }}
                        className={cn(
                          "flex-1 rounded-[1px]",
                          s === "healthy"
                            ? "bg-emerald-500/70"
                            : s === "degraded"
                            ? "bg-yellow-500"
                            : "bg-destructive"
                        )}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[9px] text-muted-foreground">
                    10 pings ago
                  </span>
                  <span className="text-[9px] text-muted-foreground">now</span>
                </div>
              </div>

              {/* Incidents if any */}
              {ep.recentIncidents.length > 0 && (
                <div className="border-t px-4 py-2 flex flex-col gap-1">
                  {ep.recentIncidents.map((inc, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-[10px] text-muted-foreground"
                    >
                      <span
                        className={
                          inc.type === "down"
                            ? "text-destructive"
                            : "text-yellow-500"
                        }
                      >
                        {inc.type} · {new Date(inc.startedAt).toLocaleString()}
                      </span>
                      <span>
                        {inc.resolvedAt
                          ? `resolved · ${Math.round(
                              (new Date(inc.resolvedAt).getTime() -
                                new Date(inc.startedAt).getTime()) /
                                60000
                            )} min`
                          : "ongoing"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="border-t pt-6 flex items-center justify-between">
          <p className="text-[10px] text-muted-foreground">
            Powered by <span className="text-primary">DevPulse</span> · no login
            needed
          </p>
          <p className="text-[10px] text-muted-foreground">
            auto-refreshes every 60s
          </p>
        </div>
      </div>
    </div>
  );
}
