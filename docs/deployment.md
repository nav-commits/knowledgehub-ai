# Deploying a personal demonstration

## Supabase Free

Use the existing project's dashboard. Review existing policies and role names for conflicts. These are one-time migrations, never reset a shared database.

1. In SQL Editor run supabase/migrations/001_hub.sql then 002_storage.sql as project administrator. The first enables vector and sets up private SQL grants and RLS. The second creates the private hub-originals bucket, folder and upload policies, cleanup schedules and user deletion trigger. Verify both cron jobs under Integrations → Cron. Check that vector is installed in extensions or public.
2. Give hub_runtime a fresh random password through a secure database client. For example, connect with psql as project administrator using the dashboard connection details, then use the interactive command `\password hub_runtime`. Do not include passwords in SQL files, command arguments or history. Keep the role NOSUPERUSER NOBYPASSRLS. Never use the project owner connection string in the runtime.
3. From Connect copy the transaction pooler URI (port 6543). Replace the username with hub_runtime.PROJECT_REF and use the URL-encoded runtime password. Include TLS verification, e.g. `?sslmode=verify-full`. Set DATABASE_URL server-side. Use the project's trusted CA if required. Verify the pooler recognizes the custom role. Do not expose hub in the Data API or grant anon table access.
4. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY from project settings. No service role key is needed. Enable email/password with email confirmation. Set Site URL to the canonical production origin, allow that origin plus /workspace and the corresponding localhost route during development. In Auth → Email Templates → Confirm signup use the confirmation link `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`. The handler exchanges the single-use hash and sets HTTP-only cookies. Use the production origin for confirmation testing when Site URL points there. Check Auth signup throttles and allowed recipients before opening registration.
5. Run `npm run db:types` without exported cloud variables to introspect the core migration. To compare hosted definitions run `npx supabase login`, `npx supabase link --project-ref PROJECT_REF` and `npm run db:hosted`. The hosted check is optional. Inspect differences before updating types.

## Gemini and secrets

Copy .env.example to .env.local and use an editor to enter values. Only NEXT_PUBLIC fields may appear in client bundles. Set GEMINI_API_KEY from a Google AI Studio project with billing disabled. Check current [model pricing](https://ai.google.dev/gemini-api/docs/pricing), regional eligibility and account quotas. Confirm free access to [Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite) and [Embedding 2](https://ai.google.dev/gemini-api/docs/models/gemini-embedding-2) before testing. If unavailable, leave the key unset until a supported free configuration exists.

Use GEMINI_CHAT_MODEL=gemini-3.1-flash-lite, GEMINI_EMBEDDING_MODEL=gemini-embedding-2 and EMBEDDING_DIMENSIONS=768. Keep CHUNK_SIZE=1200 and CHUNK_OVERLAP=150 initially. Generate a unique MCP_SECRET with a password manager (at least 32 random bytes). APP_URL is the exact browser origin without a trailing slash. Use http://localhost:3000 locally. NEXT_PUBLIC_REPO_URL is optional.

Run npm run seed and verify six Indexed results or existing rows. This consumes up to six embedding requests on a fresh setup. Start the app and run npm run smoke. It requests an embedding, asks a vacation question and calls MCP. Use a fresh session after seeding.

## GitHub Free and Vercel Hobby

1. Review git status, git diff --cached and git check-ignore .env.local. Exclude all private data. Create an empty GitHub repository, commit the reviewed application and push the main branch. Confirm the Checks workflow passes.
2. In Vercel choose Add New → Project, import that repository and select Next.js at the repository root. Choose Node 22, npm ci and npm run build. Use a personal Hobby account for noncommercial use. No extra services or paid fallbacks are required.
3. Enter the variables above in Project Settings → Environment Variables for Production. Use a separate test environment for untrusted previews. Leave APP_URL unset for automatic detection via VERCEL_PROJECT_PRODUCTION_URL, or set it to your exact HTTPS custom domain. Enable Vercel system environment variables. Update Supabase Site URL and redirects and redeploy after changes. Keep previews protected. The public production URL must allow the authenticated MCP self-request.
4. Check the URL in two private windows. In one create a ticket, verify absence in the other. Confirm six indexed files, ask about vacation and open the cited passage. Execute a lost-device review, approve once, then check Directory → Team leads. Run npm run smoke with APP_URL set to the deployed origin. This script uses the hosted database and Gemini directly and the deployed MCP endpoint. Run Playwright separately for browser verification.
5. For a hosted browser run export APP_URL and disposable TEST_EMAIL and TEST_PASSWORD securely before npm run test:e2e. Use a dedicated synthetic account. Set SECOND_EMAIL and SECOND_PASSWORD as well in .env.local for npm run test:storage. Delete test documents in the library before removing those accounts. Never run against unrelated records.

References include [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [Storage policies](https://supabase.com/docs/guides/storage/security/access-control), [connection pooling](https://supabase.com/docs/guides/database/connecting-to-postgres) and [Vercel limits](https://vercel.com/docs/functions/limitations).


### Company account setup

Before deploying the team version, run `supabase/migrations/003_team.sql` once after migrations 001 and 002. Confirm your administrator email. Copy the intended user's UID from Authentication → Users and replace the placeholder below in SQL Editor. Verify that exactly one row comes back. Never commit the populated query.

```sql
update hub.members set role='admin' where id='YOUR_USER_UID' returning email,role;
```

Keep email confirmation enabled. Additional confirmed accounts start pending. For testing, use separate addresses or create confirmed users in Supabase Authentication. Approve them in Settings → Employee access. Check that a shared document appears for approved employees and a private one stays hidden. Disable the test user and refresh their workspace to check access.

### Password recovery

In Supabase Authentication → URL Configuration, set Site URL to your HTTPS production origin. Add the exact production URL ending in `/reset-password` to Redirect URLs. For local development, add the matching local URL separately. Keep the signup confirmation template separate.

With Supabase's default reset email, start at **Sign in → Forgot password?** and open the newest email in the same browser profile. The server keeps the recovery verifier in a separate HTTP-only cookie. The page removes the code from the address bar after loading. Refreshing the form requires reopening the link or requesting another.

For cross-device recovery or emails sent from the dashboard, set the **Reset Password** email template to the following after configuring Site URL. The app verifies the recovery token only when the user submits a new password.

```html
<a href="{{ .SiteURL }}/reset-password#token_hash={{ .TokenHash }}">Reset password</a>
```

Signed-in users can use **Settings → Change password** with their current password. After an update, the app requests sign-out across devices. Existing access tokens can remain valid until expiry. Never paste a recovery link into chat or issue reports.
