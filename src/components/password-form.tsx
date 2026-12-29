"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "./ui/button";
import { request } from "@/lib/client";
export function PasswordForm({
  proof,
}: {
  proof?: { code: string } | { tokenHash: string };
}) {
  const [busy, setBusy] = useState(false),
    [note, setNote] = useState(""),
    [done, setDone] = useState(false);
  if (done)
    return (
      <div className="stack">
        <p role="status">{note}</p>
        <Link className="underline" href="/login">
          Sign in again
        </Link>
      </div>
    );
  return (
    <form
      method="post"
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget,
          data = Object.fromEntries(new FormData(form));
        if (data.password !== data.confirm) {
          setNote("The passwords don't match. Please try again.");
          return;
        }
        if (data.current === data.password) {
          setNote("Choose a password different from your current password.");
          return;
        }
        setBusy(true);
        setNote("");
        try {
          const result = await request<{ signOutFailed: boolean }>(
            proof ? "resetPassword" : "changePassword",
            { ...data, ...proof },
          );
          form.reset();
          setDone(true);
          setNote(
            result.signOutFailed
              ? "Password updated. We couldn't confirm sign-out on every device. Please sign out manually."
              : "Password updated. Sign in with your new password.",
          );
        } catch (err) {
          setNote((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {!proof && (
        <label>
          Current password
          <input
            name="current"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
          />
        </label>
      )}
      <label>
        New password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
        />
      </label>
      <small>
        Use at least 8 characters. You’ll need to sign in again on your devices.
      </small>
      <label>
        Confirm new password
        <input
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
        />
      </label>
      <Button disabled={busy}>{busy ? "Saving…" : "Update password"}</Button>
      <p role="alert">{note}</p>
      <Link className="underline" href="/forgot-password">
        {proof ? "Request a new link" : "Forgot password?"}
      </Link>
    </form>
  );
}
