# Model Context Protocol

MCP standardizes discovery and invocation between clients and servers. A Gemini function declaration is model-facing. MCP can be exercised without a language model, as the Directory demonstrates.

In src/lib/mcp.ts explore creates an SDK Client and StreamableHTTPClientTransport using APP_URL plus the fixed /api/mcp path. It initializes, lists schemas, validates a selected name against discovery and a fixed allowlist, calls with empty arguments and parses a text-encoded array. The server-side bearer secret is never passed to the browser. Both sides close their connections.

serve checks the secret and exact origin, registers three read-only synthetic tools and handles one request with the official WebStandardStreamableHTTPServerTransport. No session ID or server process is retained. This trades repeated setup for compatibility with stateless functions. An in-process utility would cost less but would skip discovery and protocol validation. Deployment protection, a redirect, a missing secret or an incorrect origin can block self-requests. Do not disable authorization to debug them.

tests/integration.test.ts routes real SDK requests through a Fetch adapter. tests/browser.spec.ts additionally exercises loopback HTTP via Next.js. See the [SDK server guide](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/docs/server.md).
