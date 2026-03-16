import db from "@/db";
import { projects, endpoints, alertLogs, incidents } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { notFound } from "next/navigation";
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
import { cn } from "@/lib/utils";

export default async function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const params = await searchParams;
  const allProjects = await db
    .select()
    .from(projects)
    .orderBy(projects.createdAt);
  const activeSlug = params.project ?? allProjects[0]?.slug ?? null;

  if (!activeSlug)
    return (
      <div className="p-6 text-muted-foreground font-mono text-sm">
        No projects yet.
      </div>
    );

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, activeSlug))
    .limit(1);

  if (!project) notFound();

  const projectEndpoints = await db
    .select()
    .from(endpoints)
    .where(eq(endpoints.projectId, project.id));

  const logs = await Promise.all(
    projectEndpoints.map(async (ep) => {
      const epLogs = await db
        .select()
        .from(alertLogs)
        .where(eq(alertLogs.endpointId, ep.id))
        .orderBy(desc(alertLogs.sentAt))
        .limit(20);

      return epLogs.map((log) => ({
        ...log,
        endpointName: ep.name,
        endpointUrl: ep.url,
        alertEmail: ep.alertEmail,
      }));
    })
  );

  const allLogs = logs
    .flat()
    .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
    .slice(0, 30);

  const badgeClass = {
    down: "bg-destructive/10 text-destructive border-destructive/20",
    recovery: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    degraded: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  };

  const totalDown = allLogs.filter((l) => l.type === "down").length;
  const totalRecovery = allLogs.filter((l) => l.type === "recovery").length;
  const totalDegraded = allLogs.filter((l) => l.type === "degraded").length;

  return (
    <div className="p-6 max-w-4xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <div>
        <p className="text-[10px] tracking-widest text-muted-foreground uppercase font-mono">
          {project.name}
        </p>
        <h1 className="text-xl font-bold tracking-tight font-mono mt-0.5">
          Alert history
        </h1>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-px bg-border rounded-sm overflow-hidden">
        {[
          { label: "Down alerts", value: totalDown, cls: "text-destructive" },
          {
            label: "Degraded alerts",
            value: totalDegraded,
            cls: "text-yellow-500",
          },
          {
            label: "Recoveries",
            value: totalRecovery,
            cls: "text-emerald-500",
          },
        ].map((s) => (
          <div key={s.label} className="bg-card px-5 py-4">
            <p className="text-[10px] tracking-widest text-muted-foreground uppercase font-mono mb-1">
              {s.label}
            </p>
            <p
              className={cn(
                "text-3xl font-bold font-mono tracking-tight",
                s.cls
              )}
            >
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Endpoint alert config */}
      <Card className="rounded-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-xs font-mono font-semibold tracking-widest uppercase text-muted-foreground">
            Alert configuration
          </CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {["Endpoint", "Alert email", "Status"].map((h) => (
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
              {projectEndpoints.map((ep) => (
                <TableRow key={ep.id} className="font-mono">
                  <TableCell className="pl-4 py-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium">{ep.name}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {ep.url}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="py-3 text-xs text-muted-foreground">
                    {ep.alertEmail ?? (
                      <span className="text-muted-foreground/50 italic">
                        not set
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="pr-4 py-3">
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px] rounded-sm font-mono px-1.5",
                        ep.isActive
                          ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {ep.isActive ? "active" : "paused"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Alert log */}
      <Card className="rounded-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-mono font-semibold tracking-widest uppercase text-muted-foreground">
              Recent alerts
            </CardTitle>
            <span className="text-[10px] text-muted-foreground font-mono">
              last 30
            </span>
          </div>
        </CardHeader>
        <Separator />
        {allLogs.length === 0 ? (
          <CardContent className="py-8 text-center">
            <p className="text-xs text-muted-foreground font-mono">
              No alerts yet. That's a good sign.
            </p>
          </CardContent>
        ) : (
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {["Type", "Endpoint", "Email", "Time"].map((h) => (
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
                {allLogs.map((log, i) => (
                  <TableRow key={i} className="font-mono">
                    <TableCell className="pl-4 py-2.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] rounded-sm capitalize font-mono px-1.5",
                          badgeClass[log.type]
                        )}
                      >
                        {log.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-2.5">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-medium">
                          {log.endpointName}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {log.endpointUrl}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-2.5 text-xs text-muted-foreground">
                      {log.alertEmail ?? "—"}
                    </TableCell>
                    <TableCell className="pr-4 py-2.5 text-xs text-muted-foreground tabular-nums">
                      {new Date(log.sentAt).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
