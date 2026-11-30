"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { getSafeReturnPath } from "@/lib/auth-redirect";

export default function LoginPage() {
  const router = useRouter();
  const { openAuthDialog } = useAuth();

  useEffect(() => {
    const requestedPath = new URLSearchParams(window.location.search).get("next");
    const returnTo = getSafeReturnPath(requestedPath, window.location.origin);
    openAuthDialog("login", returnTo);
    router.replace("/");
  }, [openAuthDialog, router]);

  return (
    <main className="auth-page-loading">
      <p className="status">Opening sign in...</p>
    </main>
  );
}
