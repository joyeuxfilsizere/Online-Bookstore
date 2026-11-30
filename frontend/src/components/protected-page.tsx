"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { SiteHeader } from "@/components/site-header";

export function ProtectedPage({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !session) {
      const currentPath = `${window.location.pathname}${window.location.search}`;
      router.replace(`/login?next=${encodeURIComponent(currentPath)}`);
    }
  }, [loading, session, router]);

  if (loading) return <p className="status">Loading account...</p>;
  if (!session) return null;

  return (
    <>
      <SiteHeader />
      {children}
    </>
  );
}
