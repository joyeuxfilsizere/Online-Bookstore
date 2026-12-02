"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  AUTH_RETURN_TO_KEY,
  getSafeReturnPath,
} from "@/lib/auth-redirect";

export function AuthForm({
  initialMode,
  isModal = false,
  returnTo: requestedReturnTo,
  onSuccess,
}: {
  initialMode: "signin" | "signup";
  isModal?: boolean;
  returnTo?: string;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const returnTo = getSafeReturnPath(
      requestedReturnTo ??
        new URLSearchParams(window.location.search).get("next"),
      window.location.origin,
    );

    try {
      if (!supabase) {
        setMessage("Supabase environment variables are not configured.");
        return;
      }

      const result =
        mode === "signup"
          ? await supabase.auth.signUp({
              email,
              password,
              options: {
                data: { full_name: fullName.trim() },
                emailRedirectTo: window.location.origin,
              },
            })
          : await supabase.auth.signInWithPassword({ email, password });

      if (result.error) {
        setMessage(result.error.message);
      } else if (mode === "signup") {
        setMessage(
          "Account created. Check your email if confirmation is required.",
        );
      } else {
        window.sessionStorage.removeItem(AUTH_RETURN_TO_KEY);
        if (onSuccess) onSuccess();
        else router.replace(returnTo);
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not complete the request.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function signInWithGoogle() {
    setLoading(true);
    setMessage("");

    try {
      if (!supabase) {
        setMessage("Supabase environment variables are not configured.");
        return;
      }

      const returnTo = getSafeReturnPath(
        requestedReturnTo ??
          new URLSearchParams(window.location.search).get("next"),
        window.location.origin,
      );
      if (returnTo === "/") {
        window.sessionStorage.removeItem(AUTH_RETURN_TO_KEY);
      } else {
        window.sessionStorage.setItem(AUTH_RETURN_TO_KEY, returnTo);
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });

      if (error) {
        window.sessionStorage.removeItem(AUTH_RETURN_TO_KEY);
        setMessage(error.message);
      }
    } catch (error) {
      window.sessionStorage.removeItem(AUTH_RETURN_TO_KEY);
      setMessage(
        error instanceof Error ? error.message : "Could not start Google sign-in.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className={`auth-card${isModal ? " auth-card-modal" : ""}`}>
        <p className="eyebrow">
          {mode === "signin" ? "Welcome back" : "Join us"}
        </p>
        <h1>{mode === "signin" ? "Sign in" : "Create account"}</h1>
        <form onSubmit={submit} className="stack-form">
          {mode === "signup" ? (
            <label>
              Full name
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                autoComplete="name"
                maxLength={150}
                required
              />
            </label>
          ) : null}
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              minLength={6}
              required
            />
          </label>
          <button type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "signin"
                ? "Sign in"
                : "Sign up"}
          </button>
        </form>
        <div className="auth-divider"><span>or</span></div>
        <button
          className="oauth-button"
          type="button"
          disabled={loading}
          onClick={signInWithGoogle}
        >
          {loading ? "Connecting..." : "Continue with Google"}
        </button>
        {message ? <p className="status">{message}</p> : null}
        <button
          className="text-button"
          type="button"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        >
          {mode === "signin"
            ? "Need an account? Register"
            : "Already have an account? Login"}
        </button>
        {!isModal ? (
          <p className="auth-back">
            <Link href="/">Back to books</Link>
          </p>
        ) : null}
      </section>
    </>
  );
}
