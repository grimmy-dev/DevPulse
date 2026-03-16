import { Elysia, t } from "elysia";
import db from "@/db";
import { pings } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export const pingsRoute = new Elysia({ prefix: "/pings" }).get(
  "/",
  async ({ query }) => {
    return await db
      .select()
      .from(pings)
      .where(eq(pings.endpointId, query.endpointId))
      .orderBy(desc(pings.pingedAt))
      .limit(query.limit ? Number(query.limit) : 10);
  },
  {
    query: t.Object({
      endpointId: t.String(),
      limit: t.Optional(t.String()),
    }),
  }
);
