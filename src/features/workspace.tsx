"use client";
import { PasswordForm } from "@/components/password-form";
import Link from "next/link";
import { Profile, SignOut } from "@/components/account";
import { useState, useEffect } from "react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import {
  LayoutGrid,
  MessagesSquare,
  Files,
  Search,
  Workflow,
  Ticket,
  ContactRound,
  Settings,
  Menu,
  Moon,
  Sun,
  ArrowUpRight,
} from "lucide-react";
import { displayState, sections, type Snapshot } from "@/lib/shared";
import { request } from "@/lib/client";
import { Hub, useHub } from "./context";
import { Documents, Tickets, Workflows } from "./records";
import { Assistant, SearchPanel, Directory } from "./intelligence";
const icons = [
  LayoutGrid,
  MessagesSquare,
  Files,
  Search,
  Workflow,
  Ticket,
  ContactRound,
  Settings,
];
function Dashboard() {
  const { items, enabled, go, email } = useHub();
  const docs = items.filter((i) => i.kind === "document");
  return (
    <div className="stack">
      <section className="welcome">
        <p>{email}</p>
        <h2>What would you like to find?</h2>
        <div className="row">
          <Button onClick={() => go(1)}>
            Ask a question <ArrowUpRight />
          </Button>
          <Button variant="outline" onClick={() => go(2)}>
            Add documents
          </Button>
        </div>
      </section>
      <div className="stats">
        {["Documents", "Searchable", "Conversations", "Tickets"].map(
          (label, i) => (
            <button
              className="panel"
              key={label}
              onClick={() => go([2, 2, 1, 5][i])}
            >
              {label}
              <strong>
                {
                  [
                    docs.length,
                    docs.filter((d) => d.state === "Indexed").length,
                    items.filter((d) => d.kind === "chat").length,
                    items.filter((d) => d.kind === "ticket").length,
                  ][i]
                }
              </strong>
            </button>
          ),
        )}
      </div>
      {!enabled && <p>AI assistance is currently unavailable.</p>}
      <div className="columns">
        {["Recent activity", "Conversations", "Help requests"].map(
          (title, i) => {
            const rows = items
              .filter((r) => !i || r.kind === (i === 1 ? "chat" : "run"))
              .slice(0, 5);
            return (
              <section className="panel" key={title}>
                <h3>{title}</h3>
                {rows.length ? (
                  rows.map((r) => (
                    <button
                      className="list"
                      key={r.id}
                      onClick={() =>
                        go(
                          {
                            document: 2,
                            chat: 1,
                            run: 4,
                            ticket: 5,
                            proposal: 5,
                            evaluation: 6,
                          }[r.kind],
                        )
                      }
                    >
                      {r.title}
                      <small>
                        {displayState(r.state)} ·{" "}
                        {new Date(r.updated).toLocaleDateString()}
                      </small>
                    </button>
                  ))
                ) : (
                  <p>Nothing here yet.</p>
                )}
              </section>
            );
          },
        )}
      </div>
    </div>
  );
}
export default function Workspace() {
  const [page, go] = useState(1),
    [data, set] = useState<Snapshot>(),
    [busy, wait] = useState(false),
    [message, note] = useState(""),
    [menu, toggle] = useState(false),
    [dark, theme] = useState(false);
  async function load() {
    set(await request<Snapshot>("load"));
  }
  useEffect(() => {
    void request<Snapshot>("load")
      .then(set)
      .catch((e) => note(e.message));
    queueMicrotask(() => theme(localStorage.theme === "dark"));
  }, []);
  async function run(work: () => Promise<void>, notice = "") {
    wait(true);
    note("");
    try {
      await work();
      note(notice);
    } catch (e) {
      note(
        e instanceof Error && e.name === "AbortError"
          ? "Response stopped."
          : (e as Error).message,
      );
    } finally {
      try {
        await load();
      } catch {
        note("Failed to refresh. Reload this page.");
      }
      wait(false);
    }
  }
  function act(op: string, fields: object) {
    void run(
      async () => {
        await request(op, fields);
      },
      op === "approve"
        ? "Ticket created."
        : op === "review" || op === "prepare"
          ? ""
          : "Changes saved.",
    );
  }
  function flip() {
    localStorage.theme = dark ? "light" : "dark";
    theme(!dark);
  }
  if (!data)
    return (
      <div className="login">
        {message || (
          <div className="panel animate-pulse">Opening workspace…</div>
        )}
      </div>
    );
  if (data.role === "pending" || data.role === "blocked")
    return (
      <main className="login">
        <section className="panel stack">
          <Brand />
          <h1>
            {data.role === "pending"
              ? "Waiting for approval"
              : "Access disabled"}
          </h1>
          <p>{data.email}</p>
          <p>
            {data.role === "pending"
              ? "Your administrator needs to approve your account before you can use the company workspace."
              : "Contact your administrator to restore access."}
          </p>
          <Button onClick={() => location.reload()}>Check access</Button>
          <SignOut demo={false} />
        </section>
      </main>
    );
  return (
    <Hub.Provider value={{ ...data, busy, go, run, act }}>
      <div className={"shell " + (dark ? "dark" : "")}>
        <aside className={menu ? "show" : ""}>
          <Brand />
          {sections.map((label, i) => {
            if ([0, 3].includes(i)) return null;
            const Icon = icons[i];
            return (
              <button
                key={label}
                aria-current={
                  page === i || (page === 3 && i === 2) ? "page" : undefined
                }
                onClick={() => {
                  note("");
                  go(i);
                  toggle(false);
                }}
              >
                <Icon />
                {label}
              </button>
            );
          })}
        </aside>
        <main>
          <header className="row">
            <button
              aria-label="Navigation"
              className="md:hidden"
              onClick={() => toggle(!menu)}
            >
              <Menu />
            </button>
            <h1>{sections[page]}</h1>
            <button
              aria-label="Toggle theme"
              className="ml-auto"
              onClick={flip}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <Profile
              demo={data.demo}
              email={data.email}
              onSettings={() => {
                toggle(false);
                note("");
                go(sections.indexOf("Settings"));
              }}
            />
          </header>
          <div className="content stack">
            <div className="warning">
              {data.demo && "2-hour demo · "}
              <strong>Use fictional examples only.</strong> Keep personal and
              company details private. Google Gemini processes questions and
              document text.{" "}
              <Link
                className="underline"
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy policy
              </Link>
            </div>
            {busy && (
              <div role="status">
                <small>
                  {page === 1
                    ? "Looking for an answer…"
                    : page === 4
                      ? "Checking your company policies…"
                      : page === 3
                        ? "Searching your documents…"
                        : "Working…"}
                </small>
                <progress aria-label="Working" />
              </div>
            )}
            {message && (
              <div className="warning" role="status">
                {message}
              </div>
            )}
            {
              [
                <Dashboard key="d" />,
                <Assistant key="a" />,
                <Documents key="f" />,
                <div className="stack" key="s">
                  <Button variant="outline" onClick={() => go(2)}>
                    Back to documents
                  </Button>
                  <SearchPanel />
                </div>,
                <Workflows key="w" />,
                <Tickets key="t" />,
                <Directory key="l" />,
                <section key="p" className="panel stack">
                  <h2>{data.email}</h2>
                  <Button variant="outline" onClick={() => go(0)}>
                    View recent activity
                  </Button>
                  <small>Free AI features have daily limits.</small>
                  <p>
                    {data.demo
                      ? "Demo account"
                      : data.role === "admin"
                        ? "Administrator"
                        : "Employee"}
                  </p>
                  {!data.demo && (
                    <details>
                      <summary>Change password</summary>
                      <PasswordForm />
                    </details>
                  )}
                  {data.role === "admin" && (
                    <section className="stack">
                      <h2>Employee access</h2>
                      <p>
                        Ask employees to create an account and confirm their
                        email. Approve only people you recognize.
                      </p>
                      <Button
                        disabled={busy}
                        variant="outline"
                        onClick={() => void run(async () => {})}
                      >
                        Refresh requests
                      </Button>
                      {!data.members?.length && <p>No requests yet.</p>}
                      {data.members?.map((m) => (
                        <div className="panel stack" key={m.id}>
                          <strong className="break-all">{m.email}</strong>
                          <p>
                            {m.role === "pending"
                              ? "Waiting for approval"
                              : m.role === "employee"
                                ? "Active"
                                : "Access disabled"}
                          </p>
                          <div className="row">
                            {m.role !== "employee" && (
                              <Button
                                disabled={busy}
                                onClick={() => act("allow", { id: m.id })}
                              >
                                {m.role === "blocked"
                                  ? "Restore access"
                                  : "Approve"}
                              </Button>
                            )}
                            {m.role !== "blocked" && (
                              <Button
                                variant="outline"
                                disabled={busy}
                                onClick={() => act("block", { id: m.id })}
                              >
                                {m.role === "employee"
                                  ? "Disable access"
                                  : "Decline"}
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </section>
                  )}
                  <Button onClick={flip}>
                    Use {dark ? "light" : "dark"} theme
                  </Button>
                </section>,
              ][page]
            }
          </div>
        </main>
      </div>
    </Hub.Provider>
  );
}
