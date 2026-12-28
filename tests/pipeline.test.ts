import { test, expect, vi } from "vitest";
import { ingest } from "../src/lib/documents";
import { ask } from "../src/lib/rag";
import { workflow } from "../src/lib/agent";
import { approve } from "../src/lib/items";
import { db } from "../src/lib/db";
import { local } from "../src/lib/config";
vi.mock("../src/lib/ai", () => ({
  embed: async () => [1, ...Array(767).fill(0)],
  generate: async (
    _c: unknown,
    _prompt: string,
    _opts: unknown,
    write?: (s: string) => void,
  ) => {
    if (write) {
      write("22 days");
      write(" [1]");
      return {};
    }
    return {
      functionCalls: [
        {
          name: "prepareSupportTicket",
          args: {
            title: "Portal access",
            description: "Cannot log in",
            priority: "Normal",
            category: "Access",
          },
        },
      ],
    };
  },
  structured: async () => ({
    value: {
      summary: "Use the portal",
      actions: ["Request access"],
      needsTicket: true,
    },
  }),
}));
test("provider fixtures exercise ingestion, RAG stream, workflow and human approval", async () => {
  expect(local).toBe(true);
  const id = crypto.randomUUID(),
    c = {
      id,
      email: "fixture",
      demo: true,
      signal: AbortSignal.timeout(30000),
    };
  await expect(
    ingest(c, undefined, undefined, new File(["test"], "test.txt")),
  ).rejects.toThrow(/sample/);
  const document = await ingest(c, undefined, 1);
  expect(document.state).toBe("Indexed");
  await ingest(c, document.id);
  expect(await db(id)("select * from chunks")).toHaveLength(1);
  const streamed: string[] = [];
  const saved = await ask(c, "How much leave?", undefined, (s) =>
    streamed.push(s),
  );
  expect(streamed.join("")).toEqual(saved.data.turns?.[0].answer);
  expect(saved.data.turns?.[0].hits[0].doc).toBe(document.id);
  const run = await workflow(c, "I cannot log into the leave portal", "review");
  expect(run.state).toBe("Awaiting approval");
  expect(run.data.steps).toHaveLength(3);
  expect(await db(id)("select * from items where kind='ticket'")).toHaveLength(
    0,
  );
  await approve(id, run.data.proposal!, true);
  expect(
    await db(id)("select * from items where state='Completed'"),
  ).toHaveLength(1);
}, 45000);

test("file confirmation and screening happen before storage", async () => {
  const c = {
    demo: false,
    email: "",
    id: crypto.randomUUID(),
    signal: AbortSignal.timeout(10000),
  };
  const file = new File(["Sample handbook"], "sample.txt");
  await expect(ingest(c, undefined, undefined, file)).rejects.toThrow(
    /Confirm/,
  );
  await expect(
    ingest({ ...c, demo: true }, undefined, undefined, file, true),
  ).rejects.toThrow(/sample/);
  await expect(
    ingest(
      c,
      undefined,
      undefined,
      new File(
        ["ordinary text ".repeat(120) + "employee@example.org"],
        "sample.txt",
      ),
      true,
    ),
  ).rejects.toThrow(/email address/);
  expect(await db(c.id)("select id from items")).toHaveLength(0);
}, 30000);
