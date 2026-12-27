import { neon } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const client = neon(databaseUrl);

export const db = drizzle(client);

export async function checkDatabaseConnection() {
  const result = await db.execute(sql`SELECT NOW() AS now`);
  return result.rows[0];
}
