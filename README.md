# KnowledgeHub AI

Search a fictional company's policies, inspect which passages support an answer and approve a help-desk ticket. This personal portfolio project uses a single Next.js App Router application.

![KnowledgeHub landing page](docs/home-1440.png)

[Workspace](docs/workspace-1440.png) · [Tablet](docs/home-820.png) · [Mobile](docs/home-390.png) · [Progress and verification](docs/progress.md)

## Run the local preview

Use Node 22 and npm. From the repository root run `npm ci` and `npm run dev`. Open http://localhost:3000 and choose **Try Live Demo**. Use this exact origin. With no database URL on loopback, the server runs the core migration in temporary PGlite with pgvector. It discards records on process restart. Expect a slower first request while PostgreSQL initializes. The preview supports synthetic documents, tickets and MCP. Without Gemini the six sample files remain ready for indexing. No generated answers or vectors are substituted.

## Connect the hosted services

1. Copy `.env.example` to `.env.local`. Keep the file private.
2. Follow [the deployment guide](docs/deployment.md) to run both migrations, set a dedicated database role password, configure Supabase Auth, Storage and Gemini and generate types.
3. Run `npm run seed` once against the hosted database, then restart Next.js. Open a new demo. It copies indexed synthetic policies into a fresh owner scope. Registered accounts start empty and can add samples individually.
4. Run `npm run smoke` with the configured server running. Confirm dimensions, factual retrieval and MCP. Deploy through GitHub and Vercel Hobby. A public URL has not been verified.

## Architecture

```mermaid
flowchart LR
  UI[React workspace] --> API[Next.js Route Handlers]
  API --> Auth[Supabase Auth]
  API --> Storage[Private Supabase Storage]
  API --> DB[(Supabase PostgreSQL + pgvector)]
  API --> AI[Gemini Developer API]
  API --> MCP[MCP client]
  MCP -->|Streamable HTTP| Tools[Read-only MCP route]
  API --> Agent[Review workflow]
  Agent --> DB
  Agent --> AI
```

The UI uses strict TypeScript, React Hook Form, Tailwind, a locally adapted shadcn/ui button, Inter and Lucide. Server services use Zod, the official Google Gen AI and MCP TypeScript SDKs, Supabase SSR, node-postgres and unpdf. Employees see cited answers, recommendations and ticket outcomes. Technical traces remain in the backend.

## Verify

| Command                                           | Scope                                                                 |
| ------------------------------------------------- | --------------------------------------------------------------------- |
| npm run lint / npm run typecheck / npm run format | ESLint, strict TypeScript, Prettier                                   |
| npm test                                          | Vitest units                                                          |
| npm run test:integration                          | Disposable SQL, vector, MCP and provider-fixture pipeline tests       |
| npm run eval                                      | Regenerate deterministic synthetic results                            |
| npm run build / npm start                         | Production compile and server                                         |
| npm run test:e2e                                  | Playwright against a running server, Chrome locally or Chromium on CI |
| npm run test:storage                              | Hosted two-account isolation using disposable credentials             |
| npm run smoke / npm run eval:live                 | Live calls, consume quota                                             |

Run deterministic tests without exporting hosted variables. The hosted browser scenario requires exported TEST_EMAIL and TEST_PASSWORD. See [evaluations](docs/evaluations.md).

## Operating boundaries

This is a small personal demo. Use only synthetic inputs. Free service limits, retention terms and model access can change. Never enable billing for the demo. Without quota, manual tickets and document inspection still work. Current limits include 1 MiB, 20 pages, 24 chunks, 12 turns per thread and a 250-record workspace view. No OCR, background workers or production security certification. Review [security](docs/security.md) before exposing the app.

## Engineering notes

[Architecture](docs/architecture.md) · [AI concepts](docs/ai-concepts.md) · [Embeddings](docs/embeddings.md) · [RAG walkthrough](docs/rag.md) · [Tool calling](docs/tool-calling.md) · [Agents](docs/agents.md) · [MCP](docs/mcp.md) · [Database](docs/database.md) · [Interview guide and résumé](docs/interview-guide.md) · [Five-minute demo](docs/demo-script.md)
# knowledgehub-ai
