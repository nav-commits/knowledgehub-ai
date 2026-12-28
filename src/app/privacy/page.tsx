import Link from "next/link";
export const metadata = { title: "Privacy policy · KnowledgeHub AI" };
export default function Privacy() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 leading-7">
      <Link className="underline" href="/">
        ← KnowledgeHub AI
      </Link>
      <h1 className="mt-8 text-3xl font-bold">Privacy policy</h1>
      <div className="my-6 warning">
        Use fictional examples only, even when signed in. Keep real names,
        passwords, payment details, employee records and company secrets out of
        documents, questions and tickets.
      </div>
      <article className="space-y-4 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold">
        <h2>What Google Gemini receives</h2>
        <p>
          We send search terms and questions to Google Gemini. Answers can use
          up to five matching passages and parts of the last two exchanges.
          AI-assisted support requests can include your description and relevant
          passages. Creating a ticket manually does not send it to Gemini.
        </p>
        <p>
          When an administrator uploads a document, we send its extracted text
          to Gemini in sections to make it searchable. This happens even if the
          document stays private. We do not send the original file or your
          sign-in credentials to Gemini as part of this process.
        </p>
        <p>
          This project uses the free Gemini API. Google may use submissions and
          responses to improve its products, and human reviewers may read them.
          Read the{" "}
          <a
            className="underline"
            href="https://ai.google.dev/gemini-api/terms"
          >
            Gemini API terms
          </a>
          .
        </p>
        <h2>What we store and who can see it</h2>
        <p>
          Vercel hosts the app. Supabase handles sign-in and stores account
          email addresses, access levels, uploaded files, searchable text, chat
          history, source excerpts, support requests and tickets. Administrators
          can see account emails and manage access. Employees can read documents
          shared with them. Other employees cannot browse your chats or tickets.
        </p>
        <p>
          We use cookies to keep you signed in, browser storage to remember your
          theme, and temporary usage records including hashed network addresses
          to limit abuse.
        </p>
        <h2>How long records stay</h2>
        <p>
          Demo access lasts up to two hours. Leaving the demo ends access early.
          Scheduled cleanup removes expired demo records. Signed-in workspace
          records have no automatic expiry. Signing out or disabling an account
          does not delete them.
        </p>
        <p>
          Administrators can delete documents in Documents. This removes the
          original and searchable passages. Stopping sharing only limits future
          access. Saved answers and reviews may retain excerpts. Contact the
          person who gave you access to request account or record deletion.
          Removing app data cannot recall information already sent to Google.
        </p>
        <h2>What the safety checks can miss</h2>
        <p>
          We check submitted text for common sensitive patterns on the server.
          These checks can miss names, images, hidden content and unusual
          formats. Check everything yourself before submitting.
        </p>
      </article>
    </main>
  );
}
