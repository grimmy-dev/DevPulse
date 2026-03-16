import { Elysia, t } from "elysia";
import db from "@/db";
import { monitoringSessions } from "@/db/schema";
import { eq, and, isNull, gt } from "drizzle-orm";
import {
  startSessionScheduler,
  stopSessionScheduler,
} from "@/server/worker/scheduler";

export const sessionsRoute = new Elysia({ prefix: "/sessions" })
  .get("/:projectId", async ({ params }) => {
    const [session] = await db
      .select()
      .from(monitoringSessions)
      .where(
        and(
          eq(monitoringSessions.projectId, params.projectId),
          isNull(monitoringSessions.stoppedAt),
          gt(monitoringSessions.endsAt, new Date())
        )
      )
      .limit(1);
    return session ?? null;
  })
  .post(
    "/",
    async ({ body }) => {
      const now = new Date();

      // stop existing session
      await db
        .update(monitoringSessions)
        .set({ stoppedAt: now })
        .where(
          and(
            eq(monitoringSessions.projectId, body.projectId),
            isNull(monitoringSessions.stoppedAt)
          )
        );

      const endsAt = new Date(now.getTime() + body.durationMinutes * 60 * 1000);

      const [session] = await db
        .insert(monitoringSessions)
        .values({ projectId: body.projectId, endsAt })
        .returning();

      // start per-endpoint timers
      await startSessionScheduler(body.projectId);

      return session;
    },
    {
      body: t.Object({
        projectId: t.String(),
        durationMinutes: t.Number(),
      }),
    }
  )
  .patch("/:projectId/stop", async ({ params }) => {
    await db
      .update(monitoringSessions)
      .set({ stoppedAt: new Date() })
      .where(
        and(
          eq(monitoringSessions.projectId, params.projectId),
          isNull(monitoringSessions.stoppedAt)
        )
      );

    // stop per-endpoint timers
    await stopSessionScheduler(params.projectId);

    return { success: true };
  });
