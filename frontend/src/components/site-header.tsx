import Link from "next/link";
import { BookOpen } from "lucide-react";
import { AccountActions } from "@/components/account-actions";
import { CartNavLink } from "@/components/cart-nav-link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand" href="/">
        <BookOpen size={24} strokeWidth={2.2} aria-hidden="true" />
        <span>BookStore</span>
      </Link>
      <nav aria-label="Primary navigation">
        <Link href="/">Books</Link>
        <CartNavLink />
        <Link href="/orders">Orders</Link>
        <Link href="/profile">Profile</Link>
        <AccountActions />
      </nav>
    </header>
  );
}
