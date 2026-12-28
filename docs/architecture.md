# Architecture and boundaries

The landing page renders on the server. The interactive workspace in src/features/workspace.tsx coordinates a snapshot, selection, pending state and notices. Form controls delegate to lib/client.ts. The Next.js API checks origin and size, then lib/service.ts validates the operation and obtains identity before dispatch. Streaming uses a separate fetch reader for newline-delimited JSON.

Every SQL transaction checks the runtime role and binds one owner locally. Authentication uses Supabase getUser for registered requests. Demo tokens are 256 random bits, stored as a hash in a short-lived session. This avoids creating permanent Auth accounts for visitors. Templates are read through a fixed internal owner. No template identity comes from the client.

A single repository avoids network hops between retrieval, model orchestration and persistence. MCP deliberately uses HTTP to exercise a real protocol boundary. Small synchronous processing batches suit Vercel and keep retry state explicit. At larger scale, separate ingestion queues and paginated projections would reduce latency and payload size. A function timeout can leave a run marked Running or an index marked Indexing. Retry indexing or start a fresh review after the lease expires.
