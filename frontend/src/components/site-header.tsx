"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";
import { AccountActions } from "@/components/account-actions";
import { CartNavLink } from "@/components/cart-nav-link";
import { useAuth } from "@/components/auth-provider";

export function SiteHeader() {
  const { session } = useAuth();

  return (
    <header className="site-header">
      <Link className="brand" href="/">
        <BookOpen size={24} strokeWidth={2.2} aria-hidden="true" />
        <span>BookStore</span>
      </Link>
      <nav aria-label="Primary navigation">
        <Link href="/">Books</Link>
        <CartNavLink />
        {session ? <Link href="/orders">Orders</Link> : null}
        <Link href="/profile">Profile</Link>
        <AccountActions />
      </nav>
    </header>
  );
}
