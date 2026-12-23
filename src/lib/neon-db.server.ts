import { neon } from "@neondatabase/serverless";

const connectionString = process.env.DATABASE_URL;

if (!connectionString && process.env.NODE_ENV === "production") {
  throw new Error("DATABASE_URL must point to the Neon PostgreSQL database.");
}

/** Server-only Neon SQL client for new domain code and migration utilities. */
export const neonSql = neon(connectionString || "postgres://localhost/hoteljoy_dev");

export async function checkNeonConnection() {
  const rows = await neonSql`select current_database() as database, now() as server_time`;
  return rows[0];
}
