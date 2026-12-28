import { z } from "zod";
const e = process.env;
// Never derive the MCP destination or auth redirects from a request Host header.
export function resolveOrigin(env: Record<string, string | undefined>) {
  const configured = env.APP_URL?.trim();
  if (!env.VERCEL) return new URL(configured || "http://localhost:3000").origin;
  const preview = env.VERCEL_ENV === "preview";
  const assigned = preview
    ? env.VERCEL_URL
    : env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
  const explicit = URL.parse(configured || "");
  const url =
    (!preview || !assigned) &&
    explicit?.protocol === "https:" &&
    !["localhost", "127.0.0.1", "[::1]"].includes(explicit.hostname)
      ? explicit
      : assigned
        ? new URL("https://" + assigned)
        : null;
  if (!url || url.protocol !== "https:" || url.username || url.password)
    throw new Error(
      "Set APP_URL to the HTTPS production domain or enable Vercel system environment variables.",
    );
  return url.origin;
}
export const origin = resolveOrigin(e);
export const local =
  !e.DATABASE_URL &&
  !e.VERCEL &&
  /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
export const chat = e.GEMINI_CHAT_MODEL || "gemini-3.1-flash-lite",
  model = e.GEMINI_EMBEDDING_MODEL || "gemini-embedding-2";
export const dims = z.literal(768).parse(Number(e.EMBEDDING_DIMENSIONS || 768));
export const secret =
  e.MCP_SECRET || (local ? "loopback-only-development-secret" : undefined);
export const enabled = !!e.GEMINI_API_KEY;
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function safe(e: unknown) {
  return e instanceof Problem
    ? e.message
    : "Service unavailable. Check configuration or retry later.";
}
export function requireRow<T>(row: T | undefined) {
  if (!row)
    throw new Problem("Item missing, expired or already processed.", 404);
  return row;
}
