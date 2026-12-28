# Security review

## Controls and trust boundaries

- The API checks exact Origin, bounded bodies and Zod input. Supabase SSR validates identity server-side. An opaque expiring demo cookie is hashed before lookup. The workspace shell is separate from the protected data endpoint.
- Private hub schema, transaction-local tenant identity, parameterized queries and PostgreSQL RLS isolate items and vectors. The runtime role must never own application tables or have BYPASSRLS. No service-role key is required. Only fixed synthetic template reads cross the current owner boundary.
- Each authenticated upload uses a server-reserved random path under the owner's UUID. The server accepts PDF, TXT or Markdown within 1 MiB. This size allows server validation before upload without direct browser upload credentials. No original anonymous uploads. Review other existing Storage policies because permissive PostgreSQL policies combine with OR.
- Model output is untrusted. Markdown excludes raw HTML, remote images and links. Retrieval has no tools. Tools accept validated fields and derive the owner on the server. Ticket approvals are atomic and expire after 15 minutes. Error responses omit raw provider and SQL errors.
- Requests are throttled in PostgreSQL. Fixed windows start on first use. Limits include 100 demos and 25 registrations per 24 hours, 12 attempts per IP per hour for each of demo entry, registration and sign-in, 90 operations per minute per owner, 120 model requests globally per 24 hours, 40 per registered user and 14 per demo. One user lease and four global leases limit expensive app work. Leases expire after 150 seconds. Public visitors can create three tickets per demo.
- Use a free, unbilled Gemini project. Never upload private material. Retrieved passages and questions leave the app for Google. Monitor quota in the provider dashboard. Database counters cannot detect charges caused by other clients.

## Open risks and release checks

1. Verify hosted RLS, Storage grants, email confirmation, account deletion, pooler role and cron using disposable users. Test private-window isolation and expiration on Vercel. The local tests use real PostgreSQL compiled to WebAssembly and cannot verify hosted policy interactions.
2. The backend chooses the SQL actor. A compromised server or database password breaks this boundary. Restrict connection credentials, review server logs and rotate on suspected leakage. Never use the local MCP development secret on a public host.
3. Free usage is exhaustible. Distributed visitors can consume the global pool. Supabase Auth public endpoints have their own provider controls independent of application throttles. Confirm IP header behavior, Auth rate limits and account protections before sharing. Consider signup CAPTCHA for wider use.
4. Size checks and extraction limits reduce exposure but do not scan malware or fully bound decompression costs. PDF extraction can fail on malformed or encrypted files. Storage and database writes span two services, so interrupted operations can leave orphan objects.
5. The CSP permits inline scripts for Next hydration. A nonce policy with dynamic rendering would strengthen XSS defense. No raw model HTML should be introduced. Prompt injection and misleading answers remain possible. Draft text may appear before citation validation. Stored thread snapshots can retain passages after the original is deleted.
6. The workspace fetches up to 250 recent items. Long histories may exceed response limits and older rows can fall out of view. Large deployments need pagination, explicit retention and monitoring. Timeout recovery is manual for interrupted workflows. A pending run can outlive its expired approval.
7. npm audit reported zero known vulnerabilities in the installed dependency graph during local review. Recheck the lockfile before releases. These checks do not constitute a penetration test.

See [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) and [Next.js CSP](https://nextjs.org/docs/app/guides/content-security-policy).
