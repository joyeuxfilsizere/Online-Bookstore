"use client";

import Link from "next/link";
import { BookOpen, Menu, Search, X } from "lucide-react";
import { useState } from "react";
import { AccountActions } from "@/components/account-actions";
import { CartNavLink } from "@/components/cart-nav-link";
import { useAuth } from "@/components/auth-provider";

export function SiteHeader() {
  const { session, profile, profileLoading, profileError } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const showCustomerLinks = profile?.role === "customer";
  const showAdminLink = profile?.role === "admin";
  const showCart = Boolean(session && showCustomerLinks);

  return (
    <header className="site-header" id="home">
      <Link className="brand" href="/" onClick={closeMenu}>
        <BookOpen size={24} strokeWidth={2.2} aria-hidden="true" />
        <span>BookStore</span>
      </Link>

      <button
        className="site-nav-toggle"
        type="button"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <X size={21} /> : <Menu size={21} />}
      </button>

      <nav
        className={`site-nav${menuOpen ? " is-open" : ""}`}
        id="primary-navigation"
        aria-label="Primary navigation"
      >
        {!showCustomerLinks ? (
          <Link href="/#home" onClick={closeMenu}>Home</Link>
        ) : null}
        <Link href="/#books" onClick={closeMenu}>Books</Link>
        <Link href="/#categories" onClick={closeMenu}>Categories</Link>
        <Link href="/#best-sellers" onClick={closeMenu}>Best Sellers</Link>
        {!showCustomerLinks ? (
          <>
            <Link href="/#about" onClick={closeMenu}>About Us</Link>
            <Link href="/#contact" onClick={closeMenu}>Contact</Link>
          </>
        ) : null}
        {!session ? (
          <form
            className="site-nav-search"
            action="/#books"
            role="search"
            onSubmit={closeMenu}
          >
            <input
              type="search"
              name="search"
              aria-label="Search books"
              placeholder="Search books"
            />
            <button type="submit" aria-label="Search">
              <Search size={16} aria-hidden="true" />
            </button>
          </form>
        ) : null}
        {showCart ? <CartNavLink onOpen={closeMenu} /> : null}
        {session && showCustomerLinks ? (
          <>
            <Link href="/profile" onClick={closeMenu}>My Account</Link>
            <Link href="/orders" onClick={closeMenu}>My Orders</Link>
          </>
        ) : null}
        {session && showAdminLink ? (
          <Link href="/admin" onClick={closeMenu}>Admin Dashboard</Link>
        ) : null}
        {session && !profileLoading && profileError ? (
          <span className="site-nav-error" role="status" title={profileError}>
            Could not verify account role
          </span>
        ) : null}
        <AccountActions />
      </nav>
    </header>
  );
}
