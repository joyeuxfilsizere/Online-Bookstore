"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function OAuthConsentPage() {
  const started = useRef(false);
  const [message, setMessage] = useState(
    supabase
      ? "Connecting to Google..."
      : "Supabase environment variables are not configured.",
  );

  useEffect(() => {
    if (!supabase || started.current) return;
    started.current = true;

    supabase.auth
      .signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      })
      .then(({ error }) => {
        if (error) setMessage(`Could not start Google sign-in: ${error.message}`);
      })
      .catch((error: unknown) => {
        setMessage(
          error instanceof Error
            ? `Could not start Google sign-in: ${error.message}`
            : "Could not start Google sign-in.",
        );
      });
  }, []);

  return (
    <main>
      <section className="auth-card">
        <p className="eyebrow">Google sign-in</p>
        <h1>Continue to BookStore</h1>
        <p className="status" aria-live="polite">{message}</p>
        <p className="auth-back">
          <Link href="/login">Return to sign in</Link>
        </p>
      </section>
    </main>
  );
}
