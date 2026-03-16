"use client";

import { useEndpoints } from "@/lib/queries";
import { getHealthState } from "@/lib/health";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type HealthState = "healthy" | "degraded" | "down";

const stateBadgeClass: Record<HealthState, string> = {
  healthy:
    "bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/10",
  degraded:
    "bg-yellow-500/10 text-yellow-500 border-yellow-500/20 hover:bg-yellow-500/10",
  down: "bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/10",
};

const historyBarClass: Record<HealthState | "unknown", string> = {
  healthy: "bg-emerald-500",
  degraded: "bg-yellow-500",
  down: "bg-destructive",
  unknown: "bg-muted",
};

const historyBarHeight: Record<HealthState | "unknown", string> = {
  healthy: "h-full",
  degraded: "h-3/4",
  down: "h-1/3",
  unknown: "h-1/4",
};

function Sparkline({ history }: { history: (HealthState | "unknown")[] }) {
  return (
    <TooltipProvider delayDuration={100}>
      <div className="flex items-end gap-px h-5 w-24">
        {history.map((h, i) => (
          <Tooltip key={i}>
            <TooltipTrigger asChild>
              <div
                className={cn(
                  "flex-1 rounded-[1px] cursor-default transition-opacity hover:opacity-70",
                  historyBarClass[h],
                  historyBarHeight[h]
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

export default function EndpointsTable({
  projectId,
  initialData,
  hasActiveSession,
}: {
  projectId: string;
  initialData: any;
  hasActiveSession: boolean;
}) {
  const { data: endpoints, isRefetching } = useEndpoints(
    projectId,
    initialData,
    hasActiveSession
  );

  if (!endpoints) return null;

  return (
    <Card className="rounded-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-mono font-semibold tracking-wide uppercase text-muted-foreground">
            Endpoints
          </CardTitle>
          <div className="flex items-center gap-2">
            {isRefetching && (
              <span className="text-[10px] text-muted-foreground font-mono animate-pulse">
                refreshing...
              </span>
            )}
            <span className="text-[10px] text-muted-foreground font-mono">
              last 10 pings shown
            </span>
          </div>
        </div>
      </CardHeader>
      <Separator />
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {[
                "Name",
                "Status",
                "Latency",
                "Uptime",
                "History",
                "Last check",
                "",
              ].map((h) => (
                <TableHead
                  key={h}
                  className="font-mono text-[10px] tracking-widest uppercase text-muted-foreground h-9 first:pl-4"
                >
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {endpoints.map((ep: any) => (
              <TableRow key={ep.id} className="font-mono group">
                <TableCell className="pl-4 py-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-foreground">
                      {ep.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground truncate max-w-45">
                      {ep.url}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="py-3">
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-mono rounded-sm px-1.5 capitalize",
                      stateBadgeClass[ep.state as HealthState]
                    )}
                  >
                    {ep.state}
                  </Badge>
                </TableCell>
                <TableCell className="py-3 text-xs tabular-nums">
                  {ep.lastPing?.latencyMs != null ? (
                    <span
                      className={
                        ep.lastPing.latencyMs > ep.degradedMs
                          ? "text-yellow-500"
                          : "text-foreground"
                      }
                    >
                      {ep.lastPing.latencyMs}ms
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="py-3 text-xs tabular-nums text-muted-foreground">
                  {ep.uptimePct != null ? `${ep.uptimePct}%` : "—"}
                </TableCell>
                <TableCell className="py-3">
                  <Sparkline
                    history={ep.last10.map((p: any) =>
                      getHealthState(p.statusCode, p.latencyMs, ep.degradedMs)
                    )}
                  />
                </TableCell>
                <TableCell className="py-3 text-xs text-muted-foreground">
                  {ep.lastCheckedAt
                    ? new Date(ep.lastCheckedAt).toLocaleTimeString()
                    : "never"}
                </TableCell>
                <TableCell className="py-3 pr-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    asChild
                  >
                    <Link href={`/endpoints/${ep.id}`}>
                      <ArrowUpRight size={13} />
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
