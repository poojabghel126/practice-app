import { neon } from "@neondatabase/serverless";

// Connects to Neon and creates the table the first time
export async function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  const sql = neon(process.env.DATABASE_URL);
  await sql`CREATE TABLE IF NOT EXISTS scenarios (
    id TEXT PRIMARY KEY,
    input JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
  )`;
  return sql;
}
