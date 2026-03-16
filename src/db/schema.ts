import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// enums first
export const incidentTypeEnum = pgEnum("incident_type", ["down", "degraded"]);
export const alertTypeEnum = pgEnum("alert_type", [
  "down",
  "recovery",
  "degraded",
]);

// projects
export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// endpoints
export const endpoints = pgTable("endpoints", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  url: text("url").notNull(),
  intervalMinutes: integer("interval_minutes").notNull().default(5),
  degradedMs: integer("degraded_ms").notNull().default(500),
  timeoutMs: integer("timeout_ms").notNull().default(5000),
  alertEmail: text("alert_email"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastCheckedAt: timestamp("last_checked_at"),
});

export const pings = pgTable(
  "pings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    endpointId: uuid("endpoint_id")
      .notNull()
      .references(() => endpoints.id, { onDelete: "cascade" }),
    statusCode: integer("status_code"), // null = timeout/network failure
    latencyMs: integer("latency_ms"),
    payloadBytes: integer("payload_bytes"),
    pingedAt: timestamp("pinged_at").defaultNow().notNull(),
  },
  (table) => ({
    endpointPingedAtIdx: index("endpoint_pinged_at_idx").on(
      table.endpointId,
      table.pingedAt
    ),
  })
);

// incidents
export const incidents = pgTable("incidents", {
  id: uuid("id").defaultRandom().primaryKey(),
  endpointId: uuid("endpoint_id")
    .notNull()
    .references(() => endpoints.id, { onDelete: "cascade" }),
  type: incidentTypeEnum("type").notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at"), // null = still ongoing
});

// alert_logs
export const alertLogs = pgTable("alert_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  endpointId: uuid("endpoint_id")
    .notNull()
    .references(() => endpoints.id, { onDelete: "cascade" }),
  incidentId: uuid("incident_id")
    .notNull()
    .references(() => incidents.id),
  type: alertTypeEnum("type").notNull(),
  sentAt: timestamp("sent_at").defaultNow().notNull(),
});

export const monitoringSessions = pgTable("monitoring_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  endsAt: timestamp("ends_at").notNull(),
  stoppedAt: timestamp("stopped_at"), // null = still running
});
