# Annotated request walkthrough

Follow the actual code path with the suggested question “How many vacation days do I get?” after indexing. This is a trace guide, not a recorded Gemini response.

1. Assistant.send in src/features/intelligence.tsx posts the question and optional conversation UUID to /api/hub. The browser can abort the fetch.
2. The handler checks origin and request size. handle in src/lib/service.ts validates input, resolves identity and reserves a database lease. An existing thread is loaded under RLS.
3. ask → search in src/lib/rag.ts calls embed. The budget is charged before contacting Gemini. A query vector must contain 768 finite numbers.
4. nearest compares authorized, indexed, same-model chunks using pgvector cosine distance. It keeps up to five hits scoring at least 0.45. This threshold is a starting assumption, not a calibrated probability.
5. With no hits the server returns a fixed insufficiency notice. Otherwise it sends numbered text and two bounded history turns as untrusted data. The separate system instruction says to use only source evidence. No tools are available to this call.
6. generate streams text as JSON lines. A preview is provisional. citations parses numeric markers, checks bounds and rejects unsupported answers without a marker. Only validated answers are stored, together with retrieved snapshots, timing and usage. Selecting [1] in the source list reveals the first hit, its document ID, page and chunk.
7. Compare the cited passage with the actual answer. The synthetic vacation policy specifies 22 days. A valid source number can still point to irrelevant text. Reviewers must check entailment, contradictory sources and omissions.

Retrieval lets policies change without retraining a model. Sending the entire library would simplify selection for a tiny corpus but increases cost and distractors. Reranking or hybrid search may improve recall. Measure misses before adding complexity.
