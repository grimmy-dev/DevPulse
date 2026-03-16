"use client";

import { useEndpointDetail } from "@/lib/queries";
import { getHealthState } from "@/lib/health";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type HealthState = "healthy" | "degraded" | "down";

const stateBadgeClass: Record<HealthState, string> = {
  healthy: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  degraded: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  down: "bg-destructive/10 text-destructive border-destructive/20",
};

const stateTextClass: Record<HealthState, string> = {
  healthy: "text-emerald-500",
  degraded: "text-yellow-500",
  down: "text-destructive",
};

const historyBarBg: Record<HealthState | "unknown", string> = {
  healthy: "bg-emerald-500",
  degraded: "bg-yellow-500",
  down: "bg-destructive",
  unknown: "bg-muted",
};

const historyBarH: Record<HealthState | "unknown", string> = {
  healthy: "h-full",
  degraded: "h-3/4",
  down: "h-1/3",
  unknown: "h-1/4",
};

function UptimeBar({ history }: { history: (HealthState | "unknown")[] }) {
  return (
    <TooltipProvider delayDuration={80}>
      <div className="flex items-end gap-px h-8 w-full">
        {history.map((h, i) => (
          <Tooltip key={i}>
            <TooltipTrigger asChild>
              <div
                className={cn(
                  "flex-1 rounded-[1px] cursor-default hover:opacity-70 transition-opacity",
                  historyBarBg[h],
                  historyBarH[h]
                )}
              />
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs font-mono capitalize">
              {h}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}

function MetaRow({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[10px] tracking-widest uppercase text-muted-foreground font-mono">
        {label}
      </span>
      <span
        className={cn(
          "text-sm font-semibold font-mono tabular-nums",
          valueClass ?? "text-foreground"
        )}
      >
        {value}
      </span>
    </div>
  );
}

export default function EndpointDetail({
  id,
  initialData,
  hasActiveSession,
}: {
  id: string;
  initialData: any;
  hasActiveSession: boolean;
}) {
  const { data: endpoint } = useEndpointDetail(
    id,
    initialData,
    hasActiveSession
  );

  if (!endpoint) return null;

  const state = endpoint.state as HealthState;

  const uptimeCards = [
    { period: "24h", pct: endpoint.uptime24h },
    { period: "7d", pct: endpoint.uptime7d },
    { period: "30d", pct: endpoint.uptime30d },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border rounded-sm overflow-hidden">
        {[
          {
            label: "Current status",
            value: endpoint.lastPing?.statusCode?.toString() ?? "—",
            valueClass: stateTextClass[state],
          },
          {
            label: "Avg latency",
            value: endpoint.lastPing?.latencyMs
              ? `${endpoint.lastPing.latencyMs}ms`
              : "—",
          },
          {
            label: "Last checked",
            value: endpoint.lastCheckedAt
              ? new Date(endpoint.lastCheckedAt).toLocaleTimeString()
              : "never",
          },
          { label: "Ping interval", value: `${endpoint.intervalMinutes} min` },
        ].map((s) => (
          <Card key={s.label} className="rounded-none border-0 shadow-none">
            <CardContent className="pt-4 pb-4">
              <MetaRow {...s} />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Uptime breakdown */}
      <div className="grid grid-cols-3 gap-3">
        {uptimeCards.map(({ period, pct }) => (
          <Card key={period} className="rounded-sm">
            <CardContent className="pt-4 pb-4 flex flex-col gap-2">
              <p className="text-[10px] tracking-widest text-muted-foreground uppercase font-mono">
                Uptime {period}
              </p>
              <p
                className={cn(
                  "text-3xl font-bold font-mono tracking-tight",
                  pct == null
                    ? "text-muted-foreground"
                    : pct >= 99
                    ? "text-emerald-500"
                    : pct >= 95
                    ? "text-yellow-500"
                    : "text-destructive"
                )}
              >
                {pct != null ? `${pct}%` : "—"}
              </p>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full",
                    pct == null
                      ? "w-0"
                      : pct >= 99
                      ? "bg-emerald-500"
                      : pct >= 95
                      ? "bg-yellow-500"
                      : "bg-destructive"
                  )}
                  style={{ width: `${pct ?? 0}%` }}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Ping history bar */}
      <Card className="rounded-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-mono font-semibold tracking-widest uppercase text-muted-foreground">
              Last {endpoint.last10.length} pings
            </CardTitle>
            <span className="text-[10px] text-muted-foreground font-mono">
              last checked{" "}
              {endpoint.lastCheckedAt
                ? new Date(endpoint.lastCheckedAt).toLocaleTimeString()
                : "never"}
            </span>
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4 pb-5">
          <UptimeBar
            history={endpoint.last10.map((p: any) =>
              getHealthState(p.statusCode, p.latencyMs, endpoint.degradedMs)
            )}
          />
          <div className="flex justify-between mt-2">
            <span className="text-[10px] text-muted-foreground font-mono">
              oldest
            </span>
            <span className="text-[10px] text-muted-foreground font-mono">
              latest
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Recent pings table */}
      <Card className="rounded-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-mono font-semibold tracking-widest uppercase text-muted-foreground">
              Recent pings
            </CardTitle>
            <span className="text-[10px] text-muted-foreground font-mono">
              last {endpoint.last10.length}
            </span>
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {["Time", "Status", "Latency", "Payload", "State"].map((h) => (
                  <TableHead
                    key={h}
                    className="font-mono text-[10px] tracking-widest uppercase text-muted-foreground h-9 first:pl-4 last:pr-4"
                  >
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...endpoint.last10].reverse().map((p: any, i: number) => {
                const pState = getHealthState(
                  p.statusCode,
                  p.latencyMs,
                  endpoint.degradedMs
                );
                return (
                  <TableRow key={i} className="font-mono">
                    <TableCell className="pl-4 py-2.5 text-xs text-muted-foreground tabular-nums">
                      {new Date(p.pingedAt).toLocaleTimeString()}
                    </TableCell>
                    <TableCell className="py-2.5">
                      <span
                        className={cn(
                          "text-xs font-medium tabular-nums",
                          stateTextClass[pState]
                        )}
                      >
                        {p.statusCode ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5 text-xs tabular-nums">
                      {p.latencyMs != null ? (
                        <span
                          className={
                            p.latencyMs > endpoint.degradedMs
                              ? "text-yellow-500"
                              : "text-foreground"
                          }
                        >
                          {p.latencyMs}ms
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="py-2.5 text-xs text-muted-foreground tabular-nums">
                      {p.payloadBytes
                        ? `${(p.payloadBytes / 1024).toFixed(1)} KB`
                        : "—"}
                    </TableCell>
                    <TableCell className="pr-4 py-2.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] rounded-sm capitalize font-mono px-1.5",
                          stateBadgeClass[pState]
                        )}
                      >
                        {pState}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Incidents */}
      {endpoint.recentIncidents.length > 0 && (
        <Card className="rounded-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs font-mono font-semibold tracking-widest uppercase text-muted-foreground">
              Incident history
            </CardTitle>
          </CardHeader>
          <Separator />
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {["Type", "Started", "Resolved", "Duration"].map((h) => (
                    <TableHead
                      key={h}
                      className="font-mono text-[10px] tracking-widest uppercase text-muted-foreground h-9 first:pl-4 last:pr-4"
                    >
                      {h}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {endpoint.recentIncidents.map((inc: any, i: number) => {
                  const duration = inc.resolvedAt
                    ? Math.round(
                        (new Date(inc.resolvedAt).getTime() -
                          new Date(inc.startedAt).getTime()) /
                          60000
                      )
                    : null;
                  return (
                    <TableRow key={i} className="font-mono">
                      <TableCell className="pl-4 py-2.5">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] rounded-sm capitalize font-mono px-1.5",
                            inc.type === "down"
                              ? stateBadgeClass.down
                              : stateBadgeClass.degraded
                          )}
                        >
                          {inc.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-2.5 text-xs text-muted-foreground tabular-nums">
                        {new Date(inc.startedAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="py-2.5 text-xs text-muted-foreground tabular-nums">
                        {inc.resolvedAt ? (
                          new Date(inc.resolvedAt).toLocaleString()
                        ) : (
                          <span className="text-destructive">ongoing</span>
                        )}
                      </TableCell>
                      <TableCell className="pr-4 py-2.5 text-xs text-muted-foreground tabular-nums">
                        {duration != null ? `${duration} min` : "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Config */}
      <Card className="rounded-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-xs font-mono font-semibold tracking-widest uppercase text-muted-foreground">
            Configuration
          </CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-4">
            <MetaRow
              label="Ping interval"
              value={`${endpoint.intervalMinutes} min`}
            />
            <MetaRow
              label="Degraded threshold"
              value={`${endpoint.degradedMs}ms`}
            />
            <MetaRow label="Timeout" value={`${endpoint.timeoutMs}ms`} />
            <MetaRow
              label="Alert email"
              value={endpoint.alertEmail ?? "not set"}
            />
            <MetaRow
              label="Active"
              value={endpoint.isActive ? "Yes" : "Paused"}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
