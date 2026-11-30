"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";

export default function RegisterPage() {
  const router = useRouter();
  const { openAuthDialog } = useAuth();

  useEffect(() => {
    openAuthDialog("register", "/");
    router.replace("/");
  }, [openAuthDialog, router]);

  return (
    <main className="auth-page-loading">
      <p className="status">Opening registration...</p>
    </main>
  );
}
