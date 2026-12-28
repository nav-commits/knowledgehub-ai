# From text completion to an application

A language model generates tokens from context. A standalone generation calls generate in src/lib/ai.ts directly. It demonstrates fluent output without evidence. The assistant retrieves authorized evidence first. Function calling lets the model propose a typed operation. An agent adds a control loop or sequence that observes results, chooses branches and knows when to stop. MCP describes how an application discovers and invokes externally defined capabilities.

The Google Gen AI SDK receives a server-selected model and system instructions. generate caps input at 16,000 characters and output at 1,400 tokens, applies timeouts and permits one attempt. A streamed call emits partial text. An ordinary call can return usage metadata or proposed functions. structured converts a Zod schema to JSON Schema and validates the returned JSON again. Invalid output stops the workflow. Schema conformance cannot establish factual truth.

Compare free-form summaries with structured action lists. Free text is readable but awkward for downstream decisions. Structured data supports deterministic branching but strict provider schema support varies. Test the configured model before changing defaults. See [structured output](https://ai.google.dev/gemini-api/docs/structured-output) and [function calling](https://ai.google.dev/gemini-api/docs/function-calling).
