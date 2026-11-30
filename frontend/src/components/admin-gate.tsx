"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, BookOpen, Package, Store } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { apiRequest, type Profile } from "@/lib/api";
import { AccountActions } from "@/components/account-actions";

export function AdminGate({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace("/login");
      return;
    }

    let ignore = false;
    apiRequest<Profile>("/profile/", session.access_token)
      .then((nextProfile) => {
        if (!ignore) setProfile(nextProfile);
      })
      .catch(() => {
        if (!ignore) setProfile(null);
      })
      .finally(() => {
        if (!ignore) setChecking(false);
      });

    return () => {
      ignore = true;
    };
  }, [loading, session, router]);

  if (loading || checking) return <p className="status">Checking admin access...</p>;
  if (!profile) return <p className="status error">Could not load your profile.</p>;
  if (profile.role !== "admin") {
    return (
      <main className="content-page">
        <h1>Access denied</h1>
        <p>This area is available only to administrators.</p>
        <Link className="text-button" href="/">Return to books</Link>
      </main>
    );
  }

  return (
    <>
      <header className="site-header">
        <Link className="brand" href="/admin">
          <BookOpen size={24} aria-hidden="true" />
          <span>BookStore <small>Admin</small></span>
        </Link>
        <nav aria-label="Admin navigation">
          <Link href="/"><Store size={16} aria-hidden="true" /> Store</Link>
          <Link href="/admin"><BarChart3 size={16} aria-hidden="true" /> Dashboard</Link>
          <Link href="/admin/books"><BookOpen size={16} aria-hidden="true" /> Catalog</Link>
          <Link href="/admin/orders"><Package size={16} aria-hidden="true" /> Orders</Link>
          <AccountActions />
        </nav>
      </header>
      {children}
    </>
  );
}
