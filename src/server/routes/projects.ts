import { Elysia, t } from "elysia";
import db from "@/db";
import { projects } from "@/db/schema";
import { eq } from "drizzle-orm";

export const projectsRoute = new Elysia({ prefix: "/projects" })
  .get("/", async () => {
    return await db.select().from(projects).orderBy(projects.createdAt);
  })
  .get("/slug/:slug", async ({ params }) => {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.slug, params.slug))
      .limit(1);

    if (!project) throw new Error("Project not found");
    return project;
  })
  .post(
    "/",
    async ({ body }) => {
      const [project] = await db
        .insert(projects)
        .values({
          name: body.name,
          slug: body.slug,
        })
        .returning();
      return project;
    },
    {
      body: t.Object({
        name: t.String({ minLength: 1 }),
        slug: t.String({ minLength: 1 }),
      }),
    }
  )
  .delete("/:id", async ({ params }) => {
    await db.delete(projects).where(eq(projects.id, params.id));
    return { success: true };
  });
