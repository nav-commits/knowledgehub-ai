import { z } from "zod";
const e = process.env;
export const origin = z.url().parse(e.APP_URL || "http://localhost:3000");
if (process.env.VERCEL && process.env.APP_URL && !origin.startsWith("https://"))
  throw new Error("HTTPS required");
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
