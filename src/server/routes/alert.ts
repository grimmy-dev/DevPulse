import { Elysia, t } from "elysia";
import db from "@/db";
import { alertLogs, incidents, endpoints } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export const alertsRoute = new Elysia({ prefix: "/alerts" }).get(
  "/",
  async ({ query }) => {
    const projectEndpoints = await db
      .select()
      .from(endpoints)
      .where(eq(endpoints.projectId, query.projectId));

    if (!projectEndpoints.length) return [];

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
        }));
      })
    );

    return logs
      .flat()
      .sort(
        (a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()
      )
      .slice(0, 30);
  },
  {
    query: t.Object({
      projectId: t.String(),
    }),
  }
);
