# Text to vectors

An embedding maps text to coordinates. Similar directions often indicate related meaning even with different words. Unlike literal matching, a query about leave can find a vacation rule. Names, codes and negation can still be difficult. Hybrid lexical search is a useful future comparison.

In src/lib/documents.ts ingest distinguishes fixed sample indices from authenticated uploads. It checks size, type, PDF signature and text decoding. unpdf extracts a page array. chunks in chunk.ts normalizes whitespace and slices each page separately at 1,200 characters with 150 characters repeated. More overlap helps boundary questions but increases cost. Scanned or encrypted PDFs can fail. Text without usable content is rejected.

embed in ai.ts requests 768 values and checks length and numeric type before writing. It prefixes document and question inputs differently. Each chunk gets a separate request to avoid aggregating unrelated inputs with [Embedding 2](https://ai.google.dev/gemini-api/docs/embeddings). The UI continues batches of three, up to 24 chunks. A retry resumes after persisted sequential chunks. SHA-256 detects duplicate originals.

The database uses vector(768), cosine distance and an HNSW index. For these tiny collections, exact comparison after tenant filtering can be cheaper. Query plans may choose a scan. Different models define different spaces. Change GEMINI_EMBEDDING_MODEL only with reindexing. Changing dimensions also requires a schema migration, rebuilding the index, updating validation and reseeding. Reindex existing files after changing chunk boundaries. Inspect the smoke output before claiming a live dimensionality check.
