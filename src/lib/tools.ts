import { z } from "zod";
import { FunctionCallingConfigMode } from "@google/genai";
import { generate, type Context } from "./ai";
import { ticket } from "./shared";
import { db } from "./db";
import { add, get } from "./items";
import { Problem } from "./config";
function tool<T>(
  description: string,
  schema: z.ZodType<T>,
  approval: boolean,
  run: (c: Context, args: T) => Promise<unknown>,
) {
  return {
    description,
    parametersJsonSchema: z.toJSONSchema(schema),
    approval,
    authorization: "current owner",
    execute: async (c: Context, args: unknown) => {
      const parsed = schema.parse(args);
      return { args: parsed, result: await run(c, parsed) };
    },
  };
}
export const registry = {
  listMyTickets: tool(
    "Show recent support tickets",
    z.object({}).strict(),
    false,
    (c) =>
      db(c.id)(
        "select id,title,state from items where kind='ticket' order by updated desc limit 10",
      ),
  ),
  getTicketStatus: tool(
    "Check a ticket by UUID",
    z.object({ id: z.uuid() }).strict(),
    false,
    async (c, a) => (await get(c.id, a.id, "ticket")).state,
  ),
  prepareSupportTicket: tool(
    "Prepare a ticket for human approval",
    ticket,
    true,
    async (c, args) => {
      const p = await add(db(c.id), "proposal", args.title, "Pending", {
        ticket: args,
        expires: Date.now() + 900000,
      });
      return { proposal: p.id, ticket: args };
    },
  ),
};
export async function callTool(c: Context, question: string, prepare = false) {
  const allowed = prepare
    ? (["prepareSupportTicket"] as const)
    : (Object.keys(registry) as (keyof typeof registry)[]);
  const response = await generate(c, question, {
    tools: [
      {
        functionDeclarations: allowed.map((name) => ({
          name,
          description: registry[name].description,
          parametersJsonSchema: registry[name].parametersJsonSchema,
        })),
      },
    ],
    toolConfig: {
      functionCallingConfig: { mode: FunctionCallingConfigMode.ANY },
    },
  });
  const calls = response.functionCalls || [];
  const name = allowed.find((n) => n === calls[0]?.name);
  if (!name || calls.length !== 1)
    throw new Problem("Expected one allowed ticket tool.");
  return {
    name,
    approval: registry[name].approval,
    ...(await registry[name].execute(c, calls[0].args ?? {})),
    usage: response.usageMetadata,
  };
}
