"use client";

import Link from "next/link";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  AUTH_RETURN_TO_KEY,
  getSafeReturnPath,
} from "@/lib/auth-redirect";

export function AuthForm({
  initialMode,
  isModal = false,
  returnTo: requestedReturnTo,
}: {
  initialMode: "signin" | "signup";
  isModal?: boolean;
  returnTo?: string;
}) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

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
          {initialMode === "signin" ? "Welcome back" : "Join us"}
        </p>
        <h1>
          {initialMode === "signin"
            ? "Sign in with Google"
            : "Create an account with Google"}
        </h1>
        <p>
          Use your Google account to continue. New customers can register
          automatically.
        </p>
        <button
          className="oauth-button"
          type="button"
          disabled={loading}
          onClick={signInWithGoogle}
        >
          {loading ? "Connecting..." : "Continue with Google"}
        </button>
        {message ? <p className="status">{message}</p> : null}
        {!isModal ? (
          <p className="auth-back">
            <Link href="/">Back to books</Link>
          </p>
        ) : null}
      </section>
    </>
  );
}
