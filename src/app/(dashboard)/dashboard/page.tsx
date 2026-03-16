import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { client } from "@/lib/client";
import { cn } from "@/lib/utils";
import { PlusCircle } from "lucide-react";
import Link from "next/link";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import db from "@/db";
import { monitoringSessions, projects } from "@/db/schema";
import { eq, gt, isNull, and } from "drizzle-orm";
import MonitoringSession from "@/components/monitoring-session";
import EndpointsTable from "@/components/endpoints-table";

// ── types & mock data ────────────────────────────────────────────────────────

type HealthState = "healthy" | "degraded" | "down";

interface Endpoint {
  id: string;
  name: string;
  url: string;
  status: number | null;
  latency: number | null;
  state: HealthState;
  lastChecked: string;
  uptime: string;
  history: (HealthState | "unknown")[];
}

// ── helpers ──────────────────────────────────────────────────────────────────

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

function Sparkline({ history }: { history: Endpoint["history"] }) {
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

function StatCard({
  label,
  value,
  variant,
}: {
  label: string;
  value: number;
  variant: "default" | "healthy" | "degraded" | "down";
}) {
  const valueClass =
    variant === "healthy"
      ? "text-emerald-500"
      : variant === "degraded"
      ? "text-yellow-500"
      : variant === "down"
      ? "text-destructive"
      : "text-foreground";

  return (
    <Card className="rounded-sm">
      <CardContent className="pt-4 pb-4">
        <p className="text-[10px] tracking-widest text-muted-foreground uppercase mb-1 font-mono">
          {label}
        </p>
        <p
          className={cn(
            "text-3xl font-bold tracking-tight font-mono",
            valueClass
          )}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { project } = await searchParams;
  const allProjects = await db
    .select()
    .from(projects)
    .orderBy(projects.createdAt);
  const activeSlug = project ?? allProjects[0]?.slug ?? null;

  if (!activeSlug)
    return (
      <div className="p-6 text-muted-foreground font-mono text-sm">
        No projects yet.{" "}
        <Link href="/endpoints/new" className="text-primary">
          Add one →
        </Link>
      </div>
    );

  const [activeProject] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, activeSlug))
    .limit(1);

  if (!activeProject)
    return (
      <div className="p-6 text-muted-foreground font-mono text-sm">
        Project not found.
      </div>
    );

  const [activeSession] = await db
    .select()
    .from(monitoringSessions)
    .where(
      and(
        eq(monitoringSessions.projectId, activeProject.id),
        isNull(monitoringSessions.stoppedAt),
        gt(monitoringSessions.endsAt, new Date())
      )
    )
    .limit(1);

  const { data: endpoints } = await client.endpoints.summary.get({
    query: { projectId: activeProject.id },
  });

  if (!endpoints)
    return (
      <div className="p-6 text-muted-foreground font-mono text-sm">
        Endpoints not found.
      </div>
    );

  const summaryStats = [
    { label: "Total", value: endpoints.length, variant: "default" as const },
    {
      label: "Healthy",
      value: endpoints.filter((e) => e.state === "healthy").length,
      variant: "healthy" as const,
    },
    {
      label: "Degraded",
      value: endpoints.filter((e) => e.state === "degraded").length,
      variant: "degraded" as const,
    },
    {
      label: "Down",
      value: endpoints.filter((e) => e.state === "down").length,
      variant: "down" as const,
    },
  ];

  return (
    <div className="p-6 max-w-5xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs tracking-widest text-muted-foreground uppercase font-mono">
            {project}
          </p>
          <h1 className="text-xl font-bold tracking-tight font-mono mt-0.5">
            Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <MonitoringSession
            projectId={activeProject.id}
            initialSession={activeSession ?? null}
          />
          <Button
            size="sm"
            className="font-mono text-xs rounded-sm h-8 gap-1.5"
            asChild
          >
            <Link href={`/endpoints/new?project=${activeSlug}`}>
              <PlusCircle size={13} /> Add endpoint
            </Link>
          </Button>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-4 gap-3">
        {summaryStats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      {/* Endpoints table */}
      <EndpointsTable
        projectId={activeProject.id}
        initialData={endpoints}
        hasActiveSession={!!activeSession}
      />
    </div>
  );
}
