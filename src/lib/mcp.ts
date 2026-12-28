import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { z } from "zod";
import { secret, origin, Problem } from "./config";
const info = { name: "northstar", version: "1.0.0" };
const directory = {
  getCompanyDepartments: [
    "List company departments",
    ["Engineering", "Design", "People Operations", "IT"],
  ],
  getSupportCategories: [
    "List help desk categories",
    ["Access", "Hardware", "Security", "Other"],
  ],
  getCompanyDirectory: [
    "Look up synthetic department leads",
    ["Mina Park · Design", "Leo Reyes · IT", "Sana Bell · Engineering"],
  ],
} as const;
function authorization() {
  if (!secret || secret.length < 24) throw new Problem("Configure MCP_SECRET.");
  return "Bearer " + secret;
}
export async function serve(req: Request) {
  if (
    req.headers.get("authorization") !== authorization() ||
    req.headers.get("origin") !== origin
  )
    return new Response(null, { status: 403 });
  const server = new McpServer(info);
  for (const [name, [description, data]] of Object.entries(directory)) {
    server.registerTool(
      name,
      { description, inputSchema: {}, annotations: { readOnlyHint: true } },
      async () => ({ content: [{ type: "text", text: JSON.stringify(data) }] }),
    );
  }
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  try {
    await server.connect(transport);
    const r = await transport.handleRequest(req);
    return new Response(await r.arrayBuffer(), {
      headers: r.headers,
      status: r.status,
    });
  } finally {
    await server.close();
  }
}
export async function explore(name?: string, url = origin) {
  const client = new Client(info);
  const transport = new StreamableHTTPClientTransport(
    new URL("/api/mcp", url),
    {
      requestInit: {
        headers: { authorization: authorization(), origin },
        redirect: "error",
      },
      fetch: (u, i) => fetch(u, { ...i, signal: AbortSignal.timeout(8000) }),
    },
  );
  try {
    await client.connect(transport);
    const { tools } = await client.listTools();
    if (
      name &&
      (!Object.hasOwn(directory, name) || !tools.some((t) => t.name === name))
    )
      throw new Problem("Unknown MCP tool.");
    const call = name ? await client.callTool({ name, arguments: {} }) : null;
    const result = call
      ? z
          .array(z.object({ type: z.literal("text"), text: z.string() }))
          .parse(call.content)
          .map((t) => z.array(z.string()).parse(JSON.parse(t.text)))
          .flat()
      : undefined;
    return { status: "Connected", tools, name, result };
  } catch {
    throw new Problem(
      "MCP connection or call failed. Check the server URL and secret.",
    );
  } finally {
    await client.close();
  }
}
