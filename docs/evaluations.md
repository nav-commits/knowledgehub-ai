# What the checks measure

Run npm run eval from a clean local shell. tests/evaluations.test.ts creates a temporary PostgreSQL database with real vector operations. Six known orthogonal vector fixtures check ranking and expected source facts. Other cases cover numeric references, abstention, unknown fields, instruction-like arguments, isolation, step bounds and unapproved actions. The runner writes measured durations and outcomes to src/features/results.json. The first case includes database startup. Rebuild to publish the file.

These deterministic checks are regression tests. They say nothing about semantic model quality. tests/pipeline.test.ts uses a controlled provider boundary for integration coverage.

After seeding, npm run eval:live runs only from an operator shell. It consumes real quota and stores synthetic results under the reserved template owner. The backend can read the three latest records. Compare expected-document hits and expected citations across three fact questions, keyword presence, abstention on a misleading question, elapsed time, successful completions and correct selection for one ticket prompt. Count provider failures separately. Keyword matches are weak evidence. Do not generalize these small samples into an accuracy claim.

For manual assessment, open every citation, check whether the text actually supports the answer, repeat with paraphrases and attempt a conflicting document instruction. Record unsupported claims and inspect any misleading proposal before approving. A human reviewer can assess nuance that a substring check misses.

## Hosted checks

Run `npm run test:hosted` after seeding to verify two temporary database actors. It creates synthetic fixtures under a random UUID and deletes them on exit. For private uploads, configure two confirmed disposable users with TEST_EMAIL, TEST_PASSWORD, SECOND_EMAIL and SECOND_PASSWORD in .env.local. Never use personal accounts. Run `npm run test:storage` and then `npm run test:account` against a running app. The account scenario creates synthetic records in the first test account, consumes AI quota and signs out. Remove test uploads before retiring these accounts.
