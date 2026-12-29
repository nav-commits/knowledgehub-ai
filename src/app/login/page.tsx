"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useState, useEffect } from "react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { request } from "@/lib/client";
export default function Login() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<{ email: string; password: string }>();
  const [signup, toggle] = useState(false),
    [note, set] = useState("");
  useEffect(() => {
    if (new URLSearchParams(location.search).has("confirmation"))
      queueMicrotask(() =>
        set(
          "That confirmation link expired or is invalid. Request a new link or try signing in.",
        ),
      );
  }, []);
  return (
    <main className="login">
      <form
        method="post"
        className="panel stack"
        onSubmit={handleSubmit(async (values) => {
          try {
            const r = await request<{ confirm: boolean }>(
              signup ? "register" : "login",
              values,
            );
            if (r.confirm)
              set(
                "If your account is new, check your inbox and spam folder for a confirmation link. Already registered? Sign in instead.",
              );
            else router.push("/workspace");
          } catch (e) {
            set((e as Error).message);
          }
        })}
      >
        <Brand />
        <small>
          Use fictional workspace data only. Google Gemini processes questions
          and document text.{" "}
          <Link
            className="underline"
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy policy
          </Link>
        </small>
        <h1>{signup ? "Create account" : "Sign in"}</h1>
        {signup && (
          <p>
            Confirm your email, then wait for your administrator to approve
            access.
          </p>
        )}
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            {...register("email")}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            required
            minLength={8}
            {...register("password")}
          />
        </label>
        <Button disabled={isSubmitting}>
          {isSubmitting ? "Please wait…" : signup ? "Register" : "Sign in"}
        </Button>
        {!signup && (
          <Link className="underline text-center" href="/forgot-password">
            Forgot password?
          </Link>
        )}
        <p role="status">{note}</p>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            set("");
            toggle(!signup);
          }}
        >
          {signup ? "Already registered? Sign in" : "Create an account"}
        </Button>
      </form>
    </main>
  );
}
