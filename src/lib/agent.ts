import { z } from "zod";
import { structured, type Context } from "./ai";
import { callTool } from "./tools";
import { search } from "./rag";
import { add, update } from "./items";
import { db } from "./db";
import { Problem, safe } from "./config";
import type { Step } from "./shared";
export function guard(n: number) {
  if (n >= 3) throw new Problem("Workflow step limit reached.");
}
const review = z.object({
  summary: z.string().max(1600),
  actions: z.array(z.string().max(240)).max(6),
  needsTicket: z.boolean(),
});
export async function workflow(
  c: Context,
  goal: string,
  mode: "review" | "tool" | "prepare",
) {
  const q = db(c.id),
    run = await add(q, "run", goal.slice(0, 100), "Running", { steps: [] });
  const steps: Step[] = [];
  async function step<T>(name: string, fn: () => Promise<T>) {
    guard(steps.length);
    const start = Date.now();
    try {
      const result = await fn();
      steps.push({ name, result, ms: Date.now() - start });
      await update(q, run.id, "Running", { steps });
      return result;
    } catch (e) {
      steps.push({ name, result: safe(e), ms: Date.now() - start });
      throw e;
    }
  }
  try {
    if (mode === "review") {
      const { hits } = await step("Retrieve documents", () => search(c, goal));
      if (!hits.length)
        throw new Problem("No relevant sources. Index documents first.");
      const { value } = await step("Summarize and identify actions", () =>
        structured(
          c,
          "Review the evidence for this goal. Recommend a support ticket only for an actionable support issue. " +
            JSON.stringify({ goal, evidence: hits.map((h) => h.body) }),
          review,
        ),
      );
      if (!value.needsTicket) return update(q, run.id, "Completed", { steps });
      goal = JSON.stringify({ goal, review: value });
    }
    const tool = await step("Select and execute ticket tool", () =>
      callTool(c, goal, mode !== "tool"),
    );
    const proposal = z.object({ proposal: z.uuid() }).safeParse(tool.result);
    return update(
      q,
      run.id,
      proposal.success ? "Awaiting approval" : "Completed",
      { steps, proposal: proposal.data?.proposal },
    );
  } catch (e) {
    await update(q, run.id, "Failed", { steps, error: safe(e) });
    throw e;
  }
}
