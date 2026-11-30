"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { apiRequest, type Profile } from "@/lib/api";
import { AdminShell } from "@/components/admin-shell";

export function AdminGate({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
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
  }, [loading, session, router, pathname]);

  if (loading || checking) {
    return <p className="admin-access-message">Checking admin access...</p>;
  }
  if (!profile) {
    return (
      <p className="admin-access-message admin-access-error" role="alert">
        Could not load your profile.
      </p>
    );
  }
  if (profile.role !== "admin") {
    return (
      <main className="admin-denied">
        <section>
          <p className="admin-eyebrow">Admin workspace</p>
          <h1>Access denied</h1>
          <p>This area is available only to administrators.</p>
          <Link className="admin-button" href="/">Return to books</Link>
        </section>
      </main>
    );
  }

  return <AdminShell>{children}</AdminShell>;
}
