import { Elysia } from "elysia";
import { projectsRoute } from "@/server/routes/projects";
import { endpointsRoute } from "@/server/routes/endpoints";
import { pingsRoute } from "@/server/routes/pings";
import { sessionsRoute } from "@/server/routes/sessions";
import { alertsRoute } from "@/server/routes/alert";

export const app = new Elysia({ prefix: "/api" })
  .use(projectsRoute)
  .use(endpointsRoute)
  .use(pingsRoute)
  .use(alertsRoute)
  .use(sessionsRoute)
  .get("/health", () => ({ status: "ok" }));

export const GET = app.fetch;
export const POST = app.fetch;
export const PUT = app.fetch;
export const PATCH = app.fetch;
export const DELETE = app.fetch;

export type App = typeof app;
