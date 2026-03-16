import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { client } from "@/lib/client";
import { notFound } from "next/navigation";
import EndpointActions from "@/components/endpoint-actions";
import db from "@/db";
import { eq, isNull, gt, and } from "drizzle-orm";
import { monitoringSessions, projects } from "@/db/schema";
import EndpointDetail from "@/components/endpoint-detail";

type HealthState = "healthy" | "degraded" | "down";

const stateBadgeClass: Record<HealthState, string> = {
  healthy: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  degraded: "bg-yellow-500/10  text-yellow-500  border-yellow-500/20",
  down: "bg-destructive/10 text-destructive  border-destructive/20",
};

export default async function EndpointDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { data: endpoint } = await client.endpoints({ id }).detail.get();

  if (!endpoint) notFound();

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, endpoint.projectId))
    .limit(1);

  const state = endpoint.state as HealthState;

  const [activeSession] = await db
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

  return (
    <div className="p-6 max-w-4xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="self-start -ml-2 font-mono text-xs text-muted-foreground gap-1.5 h-7"
            asChild
          >
            <Link href="/dashboard">
              <ArrowLeft size={13} /> Dashboard
            </Link>
          </Button>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold font-mono tracking-tight">
              {endpoint.name}
            </h1>
            <Badge
              variant="outline"
              className={cn(
                "text-xs rounded-sm capitalize font-mono px-2",
                stateBadgeClass[state]
              )}
            >
              ● {state}
            </Badge>
          </div>
          <a
            href={endpoint.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground hover:text-foreground font-mono flex items-center gap-1 transition-colors"
          >
            {endpoint.url} <ExternalLink size={11} />
          </a>
        </div>
        <EndpointActions
          endpointId={endpoint.id}
          isActive={endpoint.isActive}
          projectSlug={project?.slug ?? ""}
          projectId={endpoint.projectId}
        />
      </div>

      <EndpointDetail
        id={endpoint.id}
        initialData={endpoint}
        hasActiveSession={!!activeSession}
      />
    </div>
  );
}
