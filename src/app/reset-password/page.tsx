"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { PasswordForm } from "@/components/password-form";
export default function Reset() {
  const read = useRef(false);
  const [proof, setProof] = useState<
    { code: string } | { tokenHash: string } | null
  >();
  useEffect(() => {
    if (read.current) return;
    read.current = true;
    const query = new URLSearchParams(location.search),
      fragment = new URLSearchParams(location.hash.slice(1));
    const code = query.get("code"),
      tokenHash = fragment.get("token_hash");
    window.history.replaceState(window.history.state, "", "/reset-password");
    queueMicrotask(() =>
      setProof(
        query.has("error") || fragment.has("error")
          ? null
          : tokenHash
            ? { tokenHash }
            : code
              ? { code }
              : null,
      ),
    );
  }, []);
  return (
    <main className="login">
      <section className="panel stack">
        <Brand />
        <h1>Reset password</h1>
        {proof === undefined ? (
          <p>Opening link…</p>
        ) : proof ? (
          <PasswordForm proof={proof} />
        ) : (
          <>
            <p>
              This link is missing, expired or invalid. Request a fresh link
              from KnowledgeHub AI.
            </p>
            <Link className="underline" href="/forgot-password">
              Request a new link
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
