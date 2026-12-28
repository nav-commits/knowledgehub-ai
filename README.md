# KnowledgeHub AI

**[Try the live demo](https://knowledgehub-ai-dun.vercel.app)** · [How it works](#how-it-works) · [Run locally](#run-locally) · [Five-minute demo guide](docs/demo-script.md)

KnowledgeHub AI helps employees find answers in company documents and get help when something goes wrong. An employee can ask how much vacation they get, open the policy behind the answer, or report a lost laptop and review a support ticket before sending it.

For HR and IT teams, the goal is to reduce repetitive questions while giving employees a way to check the original guidance. The app uses **Northstar Studio**, a fictional company, to demonstrate the experience.

## Try it in two minutes

Choose **Try Live Demo**. No account is required. Use fictional information only.

1. **Ask a question.** Try “How many vacation days do I get?” Northstar’s policy gives full-time employees 22 paid days per calendar year. Open the reference below the answer to read the policy. The app can explain the allowance, but it cannot look up your remaining balance.
2. **Get help.** Enter “I lost my work laptop. What should I do?” Northstar’s security policy calls for an urgent ticket within 15 minutes. Read the suggested steps and check any proposed ticket before approving it.
3. **My tickets.** If you approved a ticket, open it here to see its status and history. You can also create a ticket yourself. Tickets stay inside KnowledgeHub AI. They do not notify a real IT team.

![Employee workspace with a question box, suggested questions and shortcuts to documents and support](docs/workspace-1440.png)

[Mobile view](docs/workspace-390.png) · [Tablet view](docs/workspace-820.png) · [Landing page](docs/home-1440.png)

## What employees can do

| Where to go              | What you can do                                                                                                   |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| **Ask a question**       | Ask in everyday language, check supporting passages and revisit previous questions.                               |
| **Documents**            | Browse policies or search inside them. A search for “paid time off” can find a document titled “Vacation policy.” |
| **Get help**             | Describe a problem, see recommended actions and approve a suggested ticket when needed.                           |
| **My tickets**           | Create a request, update its status and review its history.                                                       |
| **Directory**            | Find team leads, departments and support categories.                                                              |
| **Profile and settings** | Return home, change the theme, view recent activity or sign out.                                                  |

### Demo and registered accounts

The **two-hour demo** gives each visitor a separate workspace with six searchable documents covering the employee handbook, vacation, remote work, security, onboarding and IT support. Visitors can also add a sample travel policy. Going to the homepage keeps the session active. Choose **Return to Workspace** to continue or **Exit demo** to end it.

**Northstar Studio** has one administrator and multiple employee accounts. After confirming their email, new users wait for approval. The administrator opens **Settings → Employee access** to approve, decline, disable or restore access.

In **Documents**, the administrator can upload a PDF, TXT or Markdown file or add a sample. Choose **Share with employees** to make it readable and searchable by approved employees. **Stop sharing** prevents future searches and reads. Previously saved answers may still contain excerpts. Conversations and tickets stay personal.

## How it works

The browser displays the workspace. A single Next.js application handles requests, checks permissions and coordinates the work. Supabase stores the information. Google Gemini helps the app understand questions and write answers.

```mermaid
flowchart TD
    Employee["Employee"] --> UI["Workspace in the browser"]
    subgraph App["Next.js application on Vercel"]
        UI --> API["Receive and validate requests"]
        API --> Logic["Search policies, answer questions and manage tickets"]
        Logic --> Directory["Directory tools via MCP"]
    end
    subgraph Cloud["Supabase"]
        Auth["Account sign-in"]
        DB[("PostgreSQL with pgvector")]
        Files["Private file storage"]
    end
    API -->|Check registered user| Auth
    Logic <-->|Records and searchable passages| DB
    Logic <-->|Original uploads| Files
    Logic <-->|Questions, selected passages and responses| AI["Google Gemini"]
```

### What each layer does

These layers describe responsibilities within one application. They live in one repository and share one main database.

| Layer                       | What it does                                                                                                            | Technology and code                                                                                                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. User interface**       | Shows forms, answers, sources, documents and tickets.                                                                   | [React components](src/features), Next.js, TypeScript, Tailwind CSS, shadcn/ui, Lucide and React Hook Form                                                                  |
| **2. Request handling**     | Receives requests from the browser, checks their format and sends back results. It can display an answer as it arrives. | [Next.js Route Handlers](src/app/api), [request handling](src/lib/service.ts) and Zod                                                                                       |
| **3. Business rules**       | Decides what happens next, such as whether a proposed ticket is still valid and who can approve it.                     | TypeScript services for [documents](src/lib/documents.ts), [tickets](src/lib/items.ts) and [reviews](src/lib/agent.ts)                                                      |
| **4. AI and search**        | Finds relevant passages, drafts answers and suggests actions.                                                           | [Google Gen AI SDK](src/lib/ai.ts), [retrieval](src/lib/rag.ts), [approved tools](src/lib/tools.ts) and [MCP](src/lib/mcp.ts)                                               |
| **5. Data storage**         | Keeps records, searchable text and original files.                                                                      | [PostgreSQL and pgvector](src/lib/db.ts) on Supabase, plus private Supabase Storage                                                                                         |
| **6. Security**             | Checks identity, limits access to each user’s records and controls usage. These checks apply across layers.             | [Supabase Auth and demo sessions](src/lib/auth.ts), [database access policies](supabase/migrations/001_hub.sql) and [file permissions](supabase/migrations/002_storage.sql) |
| **7. Testing and delivery** | Checks code changes and hosts the live app. GitHub Actions runs tests and Vercel builds deployments independently.      | [Vitest and Playwright](tests), [GitHub Actions](.github/workflows/check.yml) and [Vercel](vercel.json)                                                                     |

### Example 1 — How the app answers a vacation question

1. **Prepare the documents.** The app splits long documents into short passages called _chunks_. Gemini converts each passage into a list of 768 numbers called an _embedding_. These numbers help the app compare meanings.
2. **Find the evidence.** The server checks the employee’s session and creates an embedding for the question. The pgvector extension searches the passages that person can access. It returns up to five relevant matches.
3. **Write an answer.** Gemini receives the question, selected passages and limited conversation history. It uses that evidence to draft a response. If the search finds no relevant passages, the app says it has insufficient information.
4. **Check the sources.** The server checks that numbered references point to passages it actually retrieved before saving the answer. The employee can open those passages and check the interpretation.

This approach is called **retrieval-augmented generation (RAG)**. It lets the application use updated policies after indexing them without retraining the model. A valid reference confirms that the passage exists. The answer can still be wrong.

### Example 2 — How a lost laptop becomes a ticket

The **Get help** workflow follows a limited sequence of steps, sometimes called an AI agent. It finds the relevant policy, summarizes the instructions and decides whether to suggest a ticket.

Gemini returns the summary and actions in a predictable format called **structured output**. If a ticket is appropriate, it can request an approved application function to prepare the draft. This is **function calling**. The server checks the proposed fields before showing them to the employee.

**Only the employee can approve the draft.** A proposal expires after 15 minutes. The database records approval and creates the ticket together so a repeated click cannot create a second ticket from the same proposal.

The **Directory** works separately. It uses the Model Context Protocol (MCP), a standard way for software to discover and call tools. The app can look up fictional team leads, departments and support categories without asking Gemini to invent contact details.

## Where the data lives

Supabase hosts the main PostgreSQL database. **pgvector is an extension inside PostgreSQL**, so the app can store ordinary records and search by meaning in the same database.

The [sample documents](src/lib/shared.ts) are defined in the repository. The seed command prepares them for search. To see the stored data in Supabase, open **Table Editor**, select the **hub** schema and choose a table.

| Table      | What it contains                                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| `items`    | Document titles and metadata, conversations, saved citations, tickets, proposals, workflow records and live evaluations |
| `chunks`   | The actual searchable text in `body`, its page and document references, and the numerical representation in `embedding` |
| `sessions` | Temporary demo identities and expiration times                                                                          |
| `usage`    | Request counts that help prevent one visitor from exhausting the available quota                                        |
| `leases`   | Short-lived records that limit how many expensive operations run at once                                                |
| `members` | Confirmed accounts and their access to the company workspace |
| `uploads`  | Temporary permissions for specific upload paths                                                                         |

For an administrator’s upload, the server validates the file and extracts readable text. The original file goes into the private **hub-originals** storage bucket. The app saves the document record in `items` and its searchable passages in `chunks`. Supabase Auth manages registered identities separately.

## Limits and privacy

- The demo is for fictional data. Questions and selected passages are sent to Google Gemini. Keep confidential or personal information out of the demo.
- Files are limited to 1 MiB, 20 pages and 24 passages. Scanned PDFs need text extraction before upload. The app does not perform optical character recognition (OCR).
- The app retains up to 12 question-and-answer turns per conversation and displays up to 250 recent workspace records.
- Free-tier AI availability varies. A single question can use multiple requests. If AI quota runs out, employees can still read saved documents and manage tickets manually.

See the [security review](docs/security.md) for access controls, retention considerations and remaining risks.

## Run locally

Use Node.js 22 and npm. From the repository root, run these commands.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and choose **Try Live Demo**. Without a database URL, the local preview uses temporary PostgreSQL storage through PGlite. Restarting the server clears it. Without a Gemini key, the sample documents remain ready for indexing and AI features are unavailable.

### Connect Supabase and Gemini

1. For a fresh setup, copy [.env.example](.env.example) to `.env.local`. Keep credentials private and preserve any existing configuration.
2. Follow the [deployment guide](docs/deployment.md) to apply all three migrations, set the restricted database role, configure email sign-in and private storage, and add the Gemini key.
3. Run `npm run seed` to index the synthetic policies in the hosted database. Start a new demo session to see them.
4. With the app running, use `npm run smoke` to check live embeddings, a cited answer and the directory tools.

### Test and verify

| Command                                           | What it checks                                                                                               |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `npm run lint` and `npm run typecheck`            | Code quality and TypeScript errors                                                                           |
| `npm test` and `npm run test:integration`         | Application rules, isolated database access, vector search, MCP and a workflow using controlled AI responses |
| `npm run eval`                                    | Repeatable checks using synthetic examples                                                                   |
| `npm run build` and `npm start`                   | Build and serve the production version                                                                       |
| `npm run test:e2e`                                | Browser journeys against a running app                                                                       |
| `npm run test:hosted`                             | Database isolation and duplicate approval prevention on hosted Supabase                                      |
| `npm run test:account` and `npm run test:storage` | Registered-user journeys and file permissions using disposable accounts                                      |
| `npm run smoke` and `npm run eval:live`           | Live provider checks that consume quota                                                                      |

Keep hosted credentials out of the shell environment for local deterministic tests. Use dedicated test users for hosted checks. See [evaluation instructions](docs/evaluations.md) and [verification notes](docs/progress.md).

## Explore the implementation

- **System design** — [Architecture](docs/architecture.md) · [Database](docs/database.md) · [Deployment](docs/deployment.md)
- **AI concepts** — [Overview](docs/ai-concepts.md) · [Embeddings](docs/embeddings.md) · [RAG walkthrough](docs/rag.md)
- **Automation** — [Tool calling](docs/tool-calling.md) · [Agents](docs/agents.md) · [MCP](docs/mcp.md)
- **Presenting the project** — [Interview guide and résumé](docs/interview-guide.md) · [Demo script](docs/demo-script.md)
