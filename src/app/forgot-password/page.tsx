"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { request } from "@/lib/client";
export default function Forgot() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    queueMicrotask(() => setReady(true));
  }, []);
  const [busy, setBusy] = useState(false),
    [note, setNote] = useState("");
  return (
    <main className="login">
      <form
        method="post"
        className="panel stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const email = new FormData(e.currentTarget).get("email");
          setBusy(true);
          setNote("");
          try {
            await request("forgot", { email });
            setNote(
              "If this email is registered, check your inbox and spam folder. Open the newest link in this browser.",
            );
          } catch (err) {
            setNote((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Brand />
        <h1>Forgot password?</h1>
        <p>Enter the email you use for KnowledgeHub AI.</p>
        <label>
          Email
          <input
            disabled={!ready}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <Button disabled={!ready || busy}>
          {busy ? "Sending…" : "Send reset link"}
        </Button>
        <p role="status">{note}</p>
        <Link className="underline" href="/login">
          Back to sign in
        </Link>
      </form>
    </main>
  );
}
