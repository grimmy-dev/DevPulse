import { Elysia, t } from "elysia";
import db from "@/db";
import { endpoints, incidents, pings } from "@/db/schema";
import { eq, desc, isNull, and, gte } from "drizzle-orm";
import { getHealthState } from "@/lib/health";

export const endpointsRoute = new Elysia({ prefix: "/endpoints" })
  .get(
    "/",
    async ({ query }) => {
      return await db
        .select()
        .from(endpoints)
        .where(eq(endpoints.projectId, query.projectId))
        .orderBy(endpoints.createdAt);
    },
    {
      query: t.Object({
        projectId: t.String(),
      }),
    }
  )
  .post(
    "/",
    async ({ body }) => {
      const [endpoint] = await db
        .insert(endpoints)
        .values({
          projectId: body.projectId,
          name: body.name,
          url: body.url,
          intervalMinutes: body.intervalMinutes ?? 5,
          degradedMs: body.degradedMs ?? 500,
          timeoutMs: body.timeoutMs ?? 5000,
          alertEmail: body.alertEmail,
        })
        .returning();
      return endpoint;
    },
    {
      body: t.Object({
        projectId: t.String(),
        name: t.String({ minLength: 1 }),
        url: t.String({ minLength: 1 }),
        intervalMinutes: t.Optional(t.Number()),
        degradedMs: t.Optional(t.Number()),
        timeoutMs: t.Optional(t.Number()),
        alertEmail: t.Optional(t.String()),
      }),
    }
  )
  .patch(
    "/:id",
    async ({ params, body }) => {
      const [updated] = await db
        .update(endpoints)
        .set(body)
        .where(eq(endpoints.id, params.id))
        .returning();
      return updated;
    },
    {
      body: t.Partial(
        t.Object({
          name: t.String(),
          url: t.String(),
          intervalMinutes: t.Number(),
          degradedMs: t.Number(),
          timeoutMs: t.Number(),
          alertEmail: t.String(),
          isActive: t.Boolean(),
        })
      ),
    }
  )
  .delete("/:id", async ({ params }) => {
    await db.delete(endpoints).where(eq(endpoints.id, params.id));
    return { success: true };
  })
  .get(
    "/summary",
    async ({ query }) => {
      const projectEndpoints = await db
        .select()
        .from(endpoints)
        .where(eq(endpoints.projectId, query.projectId));

      const result = await Promise.all(
        projectEndpoints.map(async (ep) => {
          const [lastPing] = await db
            .select()
            .from(pings)
            .where(eq(pings.endpointId, ep.id))
            .orderBy(desc(pings.pingedAt))
            .limit(1);

          const last10 = await db
            .select()
            .from(pings)
            .where(eq(pings.endpointId, ep.id))
            .orderBy(desc(pings.pingedAt))
            .limit(10);

          const state = lastPing
            ? getHealthState(
                lastPing.statusCode,
                lastPing.latencyMs,
                ep.degradedMs
              )
            : "down";

          // uptime = successful pings / total pings in last 24h
          const last24h = last10.filter((p) => {
            const age = Date.now() - new Date(p.pingedAt).getTime();
            return age < 24 * 60 * 60 * 1000;
          });
          const uptimePct = last24h.length
            ? Math.round(
                (last24h.filter((p) => p.statusCode && p.statusCode < 500)
                  .length /
                  last24h.length) *
                  1000
              ) / 10
            : null;

          return {
            ...ep,
            state,
            lastPing: lastPing ?? null,
            last10: last10.reverse(), // oldest first for sparkline
            uptimePct,
          };
        })
      );

      return result;
    },
    {
      query: t.Object({
        projectId: t.String(),
      }),
    }
  )
  .get("/:id/detail", async ({ params }) => {
    const [endpoint] = await db
      .select()
      .from(endpoints)
      .where(eq(endpoints.id, params.id))
      .limit(1);

    if (!endpoint) throw new Error("Endpoint not found");

    const last10 = await db
      .select()
      .from(pings)
      .where(eq(pings.endpointId, params.id))
      .orderBy(desc(pings.pingedAt))
      .limit(10);

    const [openIncident] = await db
      .select()
      .from(incidents)
      .where(
        and(eq(incidents.endpointId, params.id), isNull(incidents.resolvedAt))
      )
      .limit(1);

    const recentIncidents = await db
      .select()
      .from(incidents)
      .where(eq(incidents.endpointId, params.id))
      .orderBy(desc(incidents.startedAt))
      .limit(10);

    // uptime calculations
    const now = Date.now();
    const windows = [24, 24 * 7, 24 * 30];
    const [uptime24h, uptime7d, uptime30d] = await Promise.all(
      windows.map(async (hours) => {
        const since = new Date(now - hours * 60 * 60 * 1000);
        const allPings = await db
          .select()
          .from(pings)
          .where(
            and(eq(pings.endpointId, params.id), gte(pings.pingedAt, since))
          );
        if (!allPings.length) return null;
        const success = allPings.filter(
          (p) => p.statusCode && p.statusCode < 500
        ).length;
        return Math.round((success / allPings.length) * 1000) / 10;
      })
    );

    const state = last10[0]
      ? getHealthState(
          last10[0].statusCode,
          last10[0].latencyMs,
          endpoint.degradedMs
        )
      : "down";

    return {
      ...endpoint,
      state,
      lastPing: last10[0] ?? null,
      last10: last10.reverse(),
      openIncident: openIncident ?? null,
      recentIncidents,
      uptime24h,
      uptime7d,
      uptime30d,
    };
  });
