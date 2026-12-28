# Typed tool calls

A model can choose a function name and argument object from declared schemas. In src/lib/tools.ts callTool generates declarations from registry and forces a single selection. The preparation route narrows the available set. The server checks the selected name, validates the arguments again and passes a verified Context separately. A proposed owner field cannot replace that context.

listMyTickets and getTicketStatus use owner-scoped reads. prepareSupportTicket writes only a proposal. Approvals in src/features/records.tsx displays the exact proposed fields. approve in items.ts accepts just an ID and resolves the stored payload. A 15-minute conditional state transition and ticket creation commit together. The proposal UUID acts as the idempotency key. Expired, foreign and replayed proposals fail.

A fixed form is simpler for known actions and remains available without AI. Model selection helps when the user expresses intent in natural language but may choose incorrectly. Never forward arbitrary HTTP targets, SQL or shell text from generated arguments. Validated arguments and results are stored in the run record.
