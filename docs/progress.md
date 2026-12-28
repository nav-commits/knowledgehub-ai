# Implementation checklist

- [x] Foundation, responsive UI, schema, session and auth handlers
- [x] Gemini adapter, streaming, structured validation and limits
- [x] Upload validation, extraction, chunking, embeddings and resumable indexing
- [x] SQL retrieval, grounded answers and inspection
- [x] Typed tools and transactional approvals
- [x] Workflow, MCP client/server and employee directory
- [x] Security review, deterministic checks and operator-only live scripts
- [x] Local production build, responsive inspection, deployment instructions and portfolio materials
- [ ] Apply hosted migrations and verify two independent Supabase accounts, email and Storage
- [x] Confirm live Gemini dimensions, streaming, structured output, tool calls and one grounded retrieval case
- [ ] Publish to GitHub and Vercel, exercise public demo and verify cleanup

Local evidence includes passing build, lint, strict typing, five unit tests, five integration tests, 17 deterministic checks and one production Chrome flow. The credential-dependent browser scenario was skipped. Browser screenshots cover widths of 390, 820 and 1440 pixels. The pipeline fixture replaces the provider boundary only in tests. No production or hosted acceptance claim is implied.

## Live Gemini smoke check

A temporary local demo indexed Vacation policy.md using gemini-embedding-2. The 768-value validator and vector(768) insert succeeded. Gemini 3.1 Flash-Lite streamed the correct 22-day answer with reference [1]. The saved turn referenced Vacation policy.md. Retrieval took 348 ms and generation took 8,610 ms in this run. A separate review produced validated structured output and a proposed ticket through function calling. It stopped at Awaiting approval. No ticket was approved. This uses local pgvector and does not verify Supabase Cloud or general retrieval quality.

## Supabase Cloud verification

The restricted runtime connected with full TLS verification using the packaged Supabase Root 2021 CA. PostgreSQL confirmed RLS active on items and chunks. Six synthetic documents were indexed and a new demo session loaded six indexed documents. Vacation policy ranked first at 0.774 cosine similarity. After an initial provider failure and a longer streaming timeout, npm run smoke passed with 768 dimensions, a cited 22-day answer, discovery of three MCP tools and successful getCompanyDepartments execution. Hosted account and private Storage isolation tests remain pending.

## Release checks

After simplifying the employee workspace, Chrome verified the main demo, document and ticket flows, directory and saved review presentation. The hosted database isolation script passed with two disposable SQL actors. It checked retrieval, ownership and approval replay, then removed its fixtures. This test does not sign into Supabase Auth. The production build, lint, strict type check and five local integration tests passed after the demo seed was batched.
