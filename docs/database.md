# Ownership and transactions

Read 001_hub.sql together with src/lib/db.ts. The hub schema stays outside PostgREST. Grants apply directly to hub_runtime. The authenticated role can use a narrow Storage predicate. There are no client table grants. Application records share items with a constrained kind, UUID, timestamps, title, state and JSONB payload. Related data such as turns and source snapshots live together. This reduces joins at demo scale but increases write amplification and complicates analytics. Typed projections layer over generated column types.

Chunks reference owner and document together. Deleting a document cascades to its chunks. Both tables enforce policies against hub.actor(). The caller of tx sets this via transaction-local set_config after resolving the session. Transaction pooling cannot carry this setting into a later request. The DB trusts the server to choose identity. A leaked runtime password would defeat that assumption.

Sessions, counters, upload reservations and leases are internal operational tables. Expiry cron removes expired demo rows and counters. Registered records persist until deletion. A separate reserved UUID holds only synthetic seeds and benchmark results. Never assign a real account that UUID.

Approvals use a conditional SQL update and ticket insert within one transaction. On conflict the losing transaction updates zero rows. Counter upserts are atomic. Advisory locks serialize lease admission and ticket caps. Run tests/integration.test.ts for isolation and replay behavior.
