import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@/db/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not defined. Please add it to your .env file."
  );
}

/**
 * Neon SQL connection
 * Serverless-optimized PostgreSQL client
 */
const sql = neon(process.env.DATABASE_URL);

/**
 * Drizzle database instance
 *
 * Single export prevents multiple connections
 * Schema is imported for type-safe queries
 *
 * Usage:
 * ```ts
 * import db from "@/db";
 *
 * // Type-safe queries
 * const users = await db.query.users.findMany();
 *
 * // Raw SQL if needed
 * const result = await db.execute(sql`SELECT * FROM users`);
 * ```
 */
const db = drizzle({
  client: sql,
  schema,
  logger: process.env.NODE_ENV === "development", // Log queries in dev
});

export default db;

/**
 * Export types for convenience
 */
export type Database = typeof db;
