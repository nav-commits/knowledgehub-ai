# Interview guide

**How does an answer become grounded?** Start in Assistant.send and trace ask, embed and nearest. I restrict retrieval inside the database, number authorized passages and check the returned references. A marker proves the passage exists. I still need to check that it supports the claim.

**Why PostgreSQL?** The service already needs relational ownership and atomic approvals. pgvector lets one transaction context protect both text and embeddings. For a larger corpus I would measure recall, latency and filtering effects before changing indexes or introducing another datastore.

**Why use a private runtime role?** Both demo visitors and registered users can use the same policies. A transaction-local setting binds all reads to one identity and resets when the connection returns to the pool. The trade-off is that the backend must be trusted to resolve that identity correctly.

**How do you handle duplicate approvals?** The first transaction changes Pending to Executed only if the proposal belongs to this owner and is still valid. The same transaction creates the ticket. A second request finds no eligible row. A failure rolls back both changes. Show the concurrent test in integration.test.ts.

**Where does agency begin?** A plain generation returns text. RAG supplies evidence. A tool call selects an operation. The review workflow observes evidence and branches on a validated decision. The application still controls the allowed tools, cost, duration and write permission.

**How would you debug poor retrieval?** Verify model and dimensions, inspect extracted text, compare the known document rank to the threshold, then test paraphrases. Separate retrieval misses from generation mistakes. Improve chunking or try lexical fusion before increasing the context window.

**What did the tests establish?** Demonstrate the deterministic report and describe the synthetic vectors. Show a live result only after running the hosted suite. Avoid generalizing the small corpus to enterprise accuracy or scalability.

## Résumé bullets

- Built a strict TypeScript and Next.js knowledge workspace with Gemini SDK streaming, structured document review and source inspection backed by pgvector.
- Implemented tenant-scoped PostgreSQL queries, persistent usage controls and transactionally enforced human approval for AI-prepared support tickets.
- Integrated an MCP client and stateless Streamable HTTP server with three read-only tools, verified through SDK integration tests and a browser flow.
- Developed a 17-case deterministic evaluation suite covering retrieval fixtures, citation checks, authorization boundaries and workflow safeguards.
