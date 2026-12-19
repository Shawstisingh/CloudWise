import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sql = getDb();
    const rows = await sql`
      SELECT
        current_database() AS database_name,
        version() AS pg_version,
        NOW() AS server_time
    `;

    const row = rows[0] || {};
    const shortVersion = row.pg_version
      ? row.pg_version.split(" ").slice(0, 2).join(" ")
      : "PostgreSQL";

    return NextResponse.json({
      ok: true,
      database: row.database_name || "unknown",
      branch: process.env.NEON_BRANCH || "production",
      engine: shortVersion,
      serverTime: row.server_time || new Date().toISOString(),
    });
  } catch (error) {
    console.error("Database health check failed:", error?.message);
    return NextResponse.json(
      {
        ok: false,
        error: "Unable to connect to Neon PostgreSQL.",
      },
      { status: 500 }
    );
  }
}
