import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { neon } from "@neondatabase/serverless";

/**
 * Safe, idempotent migration runner for Neon PostgreSQL.
 * Uses DATABASE_URL_UNPOOLED (direct connection) per Neon best practices.
 */
async function main() {
  const connectionUrl =
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

  if (!connectionUrl) {
    console.error(
      "Missing DATABASE_URL_UNPOOLED (or DATABASE_URL). Ensure .env.local is loaded."
    );
    process.exit(1);
  }

  const schemaPath = resolve(process.cwd(), "db", "schema.sql");
  const rawSql = await readFile(schemaPath, "utf8");

  // Remove full-line SQL comments and split into executable statements.
  const statements = rawSql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .split(";")
    .map((stmt) => stmt.trim())
    .filter(Boolean);

  const sql = neon(connectionUrl);
  for (const statement of statements) {
    await sql.query(statement);
  }

  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `;

  console.log(
    JSON.stringify({
      ok: true,
      executedStatements: statements.length,
      tables: tables.map((t) => t.table_name),
    })
  );
}

main().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
