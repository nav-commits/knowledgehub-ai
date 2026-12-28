import { test, expect } from "vitest";
import { chunks } from "../src/lib/chunk";
import { ticket } from "../src/lib/shared";
import { citations, abstain } from "../src/lib/rag";
import { guard } from "../src/lib/agent";
import { providerError } from "../src/lib/ai";
import { safe } from "../src/lib/config";
test("normalize, preserve pages and overlap", () => {
  const parts = chunks(["a".repeat(79) + "bcd", "hello   world"], 80, 1);
  expect(parts[1].body).toBe("bcd");
  expect(parts[2]).toEqual({ page: 2, body: "hello world" });
  expect(() => chunks([" "])).toThrow(/OCR/);
  expect(() => chunks(["x"], 80, 80)).toThrow();
});
test("only supported citations", () => {
  expect(citations("[2][2]", 2)).toEqual([2]);
  expect(() => citations("[3]", 2)).toThrow();
  expect(citations(abstain, 0)).toEqual([]);
});
test("strict ticket validation", () =>
  expect(ticket.safeParse({ priority: "root" }).success).toBe(false));
test("agent hard stop", () => expect(() => guard(3)).toThrow());
test("error redaction", () => {
  expect(safe(new Error("secret"))).not.toContain("secret");
  expect(providerError(new Error("429 private")).status).toBe(429);
});
