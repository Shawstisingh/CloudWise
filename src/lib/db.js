import { neon } from "@neondatabase/serverless";

/**
 * Server-only Neon PostgreSQL client using the pooled connection string.
 * Never import this file inside a "use client" component.
 */
export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not configured. Check that .env.local exists in the project root."
    );
  }
  return neon(url);
}

/**
 * Direct (non-pooled) connection for schema setup and migrations.
 * Falls back to DATABASE_URL only if DATABASE_URL_UNPOOLED is absent.
 */
export function getDirectDb() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL_UNPOOLED is not configured. Check that .env.local exists in the project root."
    );
  }
  return neon(url);
}
