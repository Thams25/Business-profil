import { neon } from "@neondatabase/serverless";

/**
 * Supports both DATABASE_URL (standard Neon) and POSTGRES_URL (Vercel Marketplace integration).
 */
export function getDatabaseUrl(): string {
  return (process.env.DATABASE_URL || process.env.POSTGRES_URL || "").trim();
}

export function isNeonConfigured(): boolean {
  const url = getDatabaseUrl();
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

export function isBlobConfigured(): boolean {
  return Boolean((process.env.BLOB_READ_WRITE_TOKEN || "").trim());
}

/**
 * Serverless HTTP SQL query function — safe against SQL injection when used
 * with tagged template parameters (`sql\`SELECT * FROM ... WHERE id = ${id}\``).
 */
export function getSql() {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error("DATABASE_URL (or POSTGRES_URL) is not configured.");
  }
  return neon(url);
}
