import { useState, useRef } from "react";
import {
  ArrowRight,
  CalendarDays,
  Laptop,
  House,
  Files,
  LifeBuoy,
} from "lucide-react";
import Markdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { request } from "@/lib/client";
import type { Hit, Turn } from "@/lib/shared";
import { Prompt, useHub } from "./context";
function Sources({ hits, refs }: { hits: Hit[]; refs?: number[] }) {
  return (
    <>
      {hits.map((h, i) =>
        refs && !refs.includes(i + 1) ? null : (
          <details key={i}>
            <summary>
              [{i + 1}] {h.title} · p. {h.page}
              {refs?.includes(i + 1) ? " · Cited" : ""}
            </summary>
            <p>{h.body}</p>
          </details>
        ),
      )}
    </>
  );
}
function Answer({ turn: t }: { turn: Turn }) {
  const [copied, set] = useState(false);
  return (
    <article className="panel stack">
      <h3>{t.question}</h3>
      <div className="markdown">
        <Markdown
          skipHtml
          allowedElements={[
            "p",
            "strong",
            "em",
            "ul",
            "li",
            "ol",
            "code",
            "pre",
            "blockquote",
            "h2",
            "h3",
            "br",
          ]}
          unwrapDisallowed
        >
          {t.answer}
        </Markdown>
      </div>
      <Sources hits={t.hits} refs={t.citations} />

      <Button
        variant="outline"
        size="sm"
        onClick={async () => {
          await navigator.clipboard.writeText(t.answer);
          set(true);
        }}
      >
        {copied ? "Copied" : "Copy answer"}
      </Button>
    </article>
  );
}
export function Assistant() {
  const { items, run, busy, go } = useHub(),
    [id, select] = useState<string>(),
    [draft, set] = useState("");
  const controller = useRef<AbortController | null>(null);
  const chats = items.filter((i) => i.kind === "chat"),
    turns = chats.find((i) => i.id === id)?.data.turns;
  function send(text: string) {
    void run(async () => {
      const abort = (controller.current = new AbortController());
      try {
        const response = await fetch("/api/hub", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ op: "ask", text, id }),
          signal: abort.signal,
        });
        if (!response.ok) throw new Error((await response.json()).error);
        const reader = response
          .body!.pipeThrough(new TextDecoderStream())
          .getReader();
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            const event = JSON.parse(line);
            if (event.error) throw new Error(event.error);
            if (event.id) select(event.id);
            if (event.delta) set((old) => old + event.delta);
          }
        }
      } finally {
        controller.current = null;
        set("");
      }
    });
  }
  const composer = (
    <Prompt
      key={(id ?? "new") + (turns?.length ?? 0)}
      label={turns ? "Send" : "Ask"}
      placeholder={
        turns ? "Ask a follow-up question…" : "Ask a question about work…"
      }
      submit={send}
    />
  );
  return (
    <div className="ask stack">
      {!turns && !draft && (
        <section className="askHome">
          <h2>How can we help?</h2>
          <p>Ask about time off, working from home or getting support.</p>
          <div className="composer">{composer}</div>
          <div className="suggestions">
            {[
              "How many vacation days do I get?",
              "Can I work from home?",
              "What should I do if I lose my laptop?",
            ].map((q, i) => {
              const Icon = [CalendarDays, House, Laptop][i];
              return (
                <button disabled={busy} key={q} onClick={() => send(q)}>
                  <Icon />
                  {q}
                  <ArrowRight />
                </button>
              );
            })}
          </div>
          <div className="row shortcuts">
            <Button variant="ghost" onClick={() => go(2)}>
              <Files />
              Find a document
            </Button>
            <Button variant="ghost" onClick={() => go(4)}>
              <LifeBuoy />
              Get help with an issue
            </Button>
          </div>
        </section>
      )}
      {!!chats.length && (
        <div className="row">
          <select
            aria-label="Previous questions"
            value={id || ""}
            onChange={(e) => select(e.target.value || undefined)}
          >
            <option value="">Previous questions</option>
            {chats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          {id && (
            <Button variant="outline" onClick={() => select(undefined)}>
              New question
            </Button>
          )}
        </div>
      )}
      {turns?.map((t, i) => (
        <Answer key={i} turn={t} />
      ))}
      {draft && (
        <section className="panel">
          {draft}
          <small>Writing your answer…</small>
        </section>
      )}
      {turns && composer}
      {busy && (
        <Button onClick={() => controller.current?.abort()}>
          Stop response
        </Button>
      )}
    </div>
  );
}
export function SearchPanel() {
  const { run } = useHub();
  const [data, set] = useState<{ hits: Hit[]; retrievalMs: number }>();
  return (
    <section className="panel stack">
      <Prompt
        placeholder="Find a policy or topic…"
        label="Search"
        submit={(text) =>
          run(async () => set(await request("search", { text })))
        }
      />

      {data && (
        <>
          <h3>
            {data.hits.length
              ? "Matching passages"
              : "No matches. Try another phrase."}
          </h3>
          <Sources hits={data.hits} />
        </>
      )}
    </section>
  );
}

export function Directory() {
  const { run, busy } = useHub();
  const [entries, set] = useState<string[]>([]);
  return (
    <section className="panel stack">
      <h2>Company directory</h2>
      <p>Find a team or check who to contact.</p>
      <div className="row">
        {Object.entries({
          getCompanyDirectory: "Team leads",
          getCompanyDepartments: "Departments",
          getSupportCategories: "Support categories",
        }).map(([text, title]) => (
          <Button
            key={text}
            disabled={busy}
            variant="outline"
            onClick={() =>
              run(async () => {
                const data = await request<{ result: string[] }>("mcp", {
                  text,
                });
                set(data.result);
              })
            }
          >
            {title}
          </Button>
        ))}
      </div>
      <ul aria-live="polite">
        {entries.map((entry) => (
          <li className="list" key={entry}>
            {entry}
          </li>
        ))}
      </ul>
    </section>
  );
}
