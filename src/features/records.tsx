import { z } from "zod";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { request } from "@/lib/client";
import { displayState, samples, type Item } from "@/lib/shared";
import { Prompt, useHub } from "./context";
function useFilter(kind: string) {
  const { items } = useHub();
  const [term, set] = useState(""),
    [state, filter] = useState("");
  const all = items.filter((r) => r.kind === kind);
  const rows = all.filter(
    (r) =>
      r.title.toLowerCase().includes(term.toLowerCase()) &&
      (!state || r.state === state),
  );
  const controls = (
    <div className="row">
      <input
        aria-label="Search titles"
        placeholder="Search titles…"
        value={term}
        onChange={(e) => set(e.target.value)}
      />
      <select aria-label="Status" onChange={(e) => filter(e.target.value)}>
        <option value="">All statuses</option>
        {[...new Set(all.map((r) => r.state))].map((s) => (
          <option key={s} value={s}>
            {displayState(s)}
          </option>
        ))}
      </select>
    </div>
  );
  return { rows, controls };
}
function DocumentRow({
  item: r,
  index,
}: {
  item: Item;
  index: (id: string) => void;
}) {
  const { act, run, busy, role } = useHub();
  const [preview, set] = useState<{
    parts: { page: number; body: string }[];
    source?: number;
  }>();
  return (
    <details className="panel">
      <summary>
        {r.title} · {displayState(r.state)}
      </summary>
      <p>Added {new Date(r.created).toLocaleDateString()}</p>
      <p>{r.data.error}</p>
      <div className="row">
        {role !== "employee" && (
          <Button disabled={busy} onClick={() => index(r.id)}>
            {r.state === "Indexed"
              ? "Refresh"
              : r.state === "Failed"
                ? "Retry"
                : "Prepare for search"}
          </Button>
        )}
        {role === "admin" && (r.state === "Indexed" || r.data.published) && (
          <Button
            disabled={busy}
            onClick={() =>
              act(r.data.published ? "unpublish" : "publish", { id: r.id })
            }
          >
            {r.data.published ? "Stop sharing" : "Share with employees"}
          </Button>
        )}
        <Button
          variant="outline"
          onClick={() =>
            run(async () => set(await request("chunks", { id: r.id })))
          }
        >
          Read document
        </Button>
        {role !== "employee" && (
          <Button
            variant="ghost"
            onClick={() =>
              confirm("Delete this document from your library?") &&
              act("delete", { id: r.id })
            }
          >
            Delete
          </Button>
        )}
      </div>
      {preview && (
        <>
          {preview.source !== undefined ? (
            <p>{samples[preview.source][1]}</p>
          ) : preview.parts.length ? (
            preview.parts.map((part, i) => (
              <p key={i}>
                <strong>Page {part.page}</strong> · {part.body}
              </p>
            ))
          ) : (
            <p>Prepare this document to read it here.</p>
          )}
        </>
      )}
    </details>
  );
}
export function Documents() {
  const { role, demo, items, run, busy, go } = useHub();
  const { rows, controls } = useFilter("document");
  const [pending, setPending] = useState<File>();
  const [confirmed, confirmFile] = useState(false);
  function choose(file?: File) {
    confirmFile(false);
    setPending(file);
  }
  function ingest(fields: object, file?: File) {
    void run(async () => {
      let doc = await request<Item>("ingest", fields, file);
      while (doc.state === "Continue")
        doc = await request<Item>("ingest", { id: doc.id });
    }, "Your document is searchable.");
  }
  return (
    <div className="stack">
      <Button onClick={() => go(3)}>Search inside documents</Button>
      {role === "employee" ? (
        <p>Documents shared by your administrator</p>
      ) : (
        <section
          className="panel stack"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (role === "admin" && !busy) choose(e.dataTransfer.files[0]);
          }}
        >
          {role === "admin" && (
            <>
              <label>
                Drop or choose PDF, TXT or MD · 1 MiB · 20 pages
                <input
                  type="file"
                  disabled={busy}
                  accept=".pdf,.txt,.md"
                  onChange={(e) => {
                    choose(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              {pending && (
                <div className="stack" key={pending.name}>
                  <strong className="break-all">{pending.name}</strong>
                  <p>
                    Google Gemini processes the document text immediately, even
                    before you share it. Check the file name and every page
                    first.
                  </p>
                  <form
                    className="stack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!confirmed) return;
                      ingest({ confirmed }, pending);
                      choose(undefined);
                    }}
                  >
                    <label className="flex items-start gap-2">
                      <input
                        style={{ width: "auto", marginTop: 4 }}
                        type="checkbox"
                        checked={confirmed}
                        onChange={(e) => confirmFile(e.target.checked)}
                        required
                      />
                      I confirm this file contains only fictional information
                      and no personal or confidential details.
                    </label>
                    <div className="row">
                      <Button disabled={busy || !confirmed} type="submit">
                        Upload document
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => choose(undefined)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
          <p>
            {demo ? "Only supplied samples are allowed. " : ""}Searchable
            documents are available to your assistant.
          </p>
          <div className="row">
            {samples.map(([name], i) =>
              items.some((r) => r.data.sample === i) ? null : (
                <Button
                  size="sm"
                  disabled={busy}
                  key={name}
                  onClick={() => ingest({ sample: i })}
                >
                  Add {name}
                </Button>
              ),
            )}
          </div>
        </section>
      )}
      {controls}
      {!rows.length && <p>No matching documents.</p>}
      {rows.map((r) => (
        <DocumentRow key={r.id} item={r} index={(id) => ingest({ id })} />
      ))}
    </div>
  );
}
export function Approvals() {
  const { items, busy, act } = useHub();
  return items
    .filter((r) => r.kind === "proposal" && r.state === "Pending")
    .map((p) => (
      <section className="panel stack" key={p.id}>
        <h3>Proposed ticket · expires in 15 minutes from creation</h3>
        <h3>{p.data.ticket?.title}</h3>
        <p>{p.data.ticket?.description}</p>
        <p>
          {p.data.ticket?.category} · {p.data.ticket?.priority} priority
        </p>
        <Button disabled={busy} onClick={() => act("approve", { id: p.id })}>
          Approve & create ticket
        </Button>
      </section>
    ));
}
export function Tickets() {
  const { busy, act } = useHub();
  const { rows, controls } = useFilter("ticket");
  return (
    <div className="stack">
      <details className="panel">
        <summary>Create a ticket</summary>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            act("ticket", {
              ticket: Object.fromEntries(new FormData(e.currentTarget)),
            });
          }}
        >
          <input
            aria-label="Title"
            name="title"
            required
            minLength={3}
            maxLength={120}
            placeholder="Title"
          />
          <textarea
            aria-label="Description"
            required
            minLength={3}
            maxLength={900}
            name="description"
            placeholder="Description"
          />
          <select name="category" aria-label="Category">
            {["Access", "Hardware", "Security", "Other"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select name="priority" aria-label="Priority">
            <option>Normal</option>
            <option>Low</option>
            <option>High</option>
          </select>
          <Button disabled={busy}>Create ticket</Button>
        </form>
      </details>
      <Prompt
        label="Draft ticket"
        placeholder="Describe a support issue"
        submit={(text) => act("prepare", { text })}
      />
      <Approvals />
      {controls}
      {!rows.length && <p>No matching tickets.</p>}
      {rows.map((r) => (
        <details key={r.id} className="panel">
          <summary>
            {r.title} · {displayState(r.state)}
          </summary>

          <p>{r.data.ticket?.description}</p>
          <p>
            {r.data.ticket?.priority} priority · {r.data.ticket?.category}
          </p>
          <select
            aria-label="Update status"
            value={r.state}
            onChange={(e) => act("status", { id: r.id, text: e.target.value })}
          >
            <option>Open</option>
            <option>In progress</option>
            <option>Resolved</option>
          </select>
          <details>
            <summary>History</summary>
            {r.data.history?.map((entry) => (
              <p key={entry}>
                {entry.replace(/\d{4}-\d{2}-\d{2}T\S+/, (d) =>
                  new Date(d).toLocaleString(),
                )}
              </p>
            ))}
          </details>
        </details>
      ))}
    </div>
  );
}

const reviewResult = z.object({
  value: z.object({ summary: z.string(), actions: z.array(z.string()) }),
});
function Review({ item }: { item: Item }) {
  const { items, go } = useHub();
  const review = reviewResult.safeParse(item.data.steps?.[1]?.result).data
    ?.value;
  const ticket = items.find(
    (t) => t.kind === "ticket" && t.id === item.data.result,
  );
  const proposal = items.find((p) => p.id === item.data.proposal);
  return (
    <article className="panel stack">
      <small>
        {new Date(item.created).toLocaleString()} ·{" "}
        {proposal?.state === "Expired" ? "Approval expired" : item.state}
      </small>
      <h3>{item.title}</h3>
      {review && (
        <>
          <p>{review.summary}</p>
          {review.actions.length > 0 && (
            <div>
              <strong>Recommended actions</strong>
              <ul className="list-disc pl-5 mt-2">
                {review.actions.map((action, i) => (
                  <li key={i}>{action}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      {item.data.error && (
        <p>
          We couldn’t complete this review. Check your documents and try again.
        </p>
      )}
      {ticket && (
        <Button variant="outline" onClick={() => go(5)}>
          View support tickets
        </Button>
      )}
      {ticket && <p>Created ticket · {ticket.title}</p>}
    </article>
  );
}
export function Workflows() {
  const { items, act } = useHub();
  return (
    <div className="stack">
      <h2>What do you need help with?</h2>
      <p>
        Describe the issue to see what to do next. If you need a ticket, you’ll
        review it before sending.
      </p>
      <Prompt
        label="Show next steps"
        placeholder="For example, I lost my work laptop"
        submit={(text) => act("review", { text })}
      />
      <Approvals />
      {items
        .filter((r) => r.kind === "run")
        .map((r) => (
          <Review key={r.id} item={r} />
        ))}
    </div>
  );
}
