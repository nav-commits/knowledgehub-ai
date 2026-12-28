"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, House, LogOut, Settings } from "lucide-react";
import { request } from "@/lib/client";
import { Button } from "./ui/button";
import { Demo } from "./demo";

type Session = "checking" | "guest" | "demo" | "member" | "unavailable";
const SessionContext = createContext<Session>("checking");
export function HomeSession({ children }: { children: ReactNode }) {
  const [session, set] = useState<Session>("checking");
  useEffect(() => {
    let version = 0;
    async function check() {
      const current = ++version;
      try {
        const state = await request<{ session: Session }>("session");
        if (current === version) set(state.session);
      } catch {
        if (current === version) set("unavailable");
      }
    }
    void check();
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      version++;
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, []);
  return (
    <SessionContext.Provider value={session}>
      {children}
    </SessionContext.Provider>
  );
}

export function SignOut({ demo }: { demo: boolean }) {
  const [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  async function leave() {
    setBusy(true);
    setFailed(false);
    try {
      await request("logout");
      window.location.replace(new URL("/", window.location.origin));
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }
  return (
    <div>
      <Button variant="outline" disabled={busy} onClick={leave}>
        <LogOut />
        {busy ? "Leaving…" : demo ? "Exit demo" : "Sign out"}
      </Button>
      {failed && <small role="alert">Could not sign out. Please retry.</small>}
    </div>
  );
}
export function HomeAccount() {
  const session = useContext(SessionContext);
  if (session === "checking")
    return <span className="h-10 w-20 animate-pulse rounded-lg bg-slate-100" />;
  return session === "member" || session === "demo" ? (
    <SignOut demo={session === "demo"} />
  ) : (
    <Link className="signin" href="/login">
      Sign in
    </Link>
  );
}
export function HomeAction() {
  const session = useContext(SessionContext);
  if (session === "checking")
    return (
      <span
        className="h-12 w-40 animate-pulse rounded-lg bg-slate-100"
        aria-label="Checking session"
      />
    );
  if (session === "guest") return <Demo />;
  return (
    <Link
      href="/workspace"
      prefetch={false}
      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 h-12 font-medium text-white hover:bg-blue-700 hover:text-white"
    >
      Return to Workspace <ArrowRight size={17} />
    </Link>
  );
}
export function HomeHint() {
  const session = useContext(SessionContext);
  return (
    <small>
      {session === "guest"
        ? "No account required · Synthetic demo data"
        : session === "demo"
          ? "Your demo is still active."
          : session === "member"
            ? "You’re signed in."
            : session === "unavailable"
              ? "We couldn’t check your session. Open your workspace to retry."
              : "Checking your session…"}
    </small>
  );
}
export function Profile({
  demo,
  email,
  onSettings,
}: {
  demo: boolean;
  email: string;
  onSettings: () => void;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  const name = demo ? "Demo visitor" : email.split("@")[0] || "My account";
  useEffect(() => {
    const close = (e: Event) => {
      if (menu.current && !menu.current.contains(e.target as Node))
        menu.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, []);
  return (
    <details
      ref={menu}
      className="profile"
      onKeyDown={(e) => {
        if (e.key === "Escape" && menu.current) {
          menu.current.open = false;
          menu.current.querySelector("summary")?.focus();
        }
      }}
    >
      <summary aria-label="Profile menu">
        <span className="avatar">{name.slice(0, 1).toUpperCase()}</span>
        <span className="hidden md:block max-w-36 truncate">{name}</span>
        <ChevronDown />
      </summary>
      <div className="profilePanel">
        <strong>{name}</strong>
        <small>{demo ? "Temporary workspace" : email}</small>
        <Link href="/" prefetch={false}>
          <House />
          Home
        </Link>
        <button
          onClick={() => {
            if (menu.current) menu.current.open = false;
            onSettings();
          }}
        >
          <Settings />
          Settings
        </button>
        <SignOut demo={demo} />
      </div>
    </details>
  );
}
