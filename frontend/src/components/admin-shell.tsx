"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  LayoutDashboard,
  PackageCheck,
} from "lucide-react";
import { AccountActions } from "@/components/account-actions";

const navigation = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/books", label: "Books & categories", icon: BookOpen },
  { href: "/admin/orders", label: "Orders", icon: PackageCheck },
];

function getCurrentPage(pathname: string) {
  return navigation.find(({ href }) =>
    href === "/admin" ? pathname === href : pathname.startsWith(href),
  )?.label ?? "Overview";
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const currentPage = getCurrentPage(pathname);

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/admin">
          <span className="admin-brand-mark"><BookOpen size={19} aria-hidden="true" /></span>
          <span>
            <strong>BookStore</strong>
            <small>Admin workspace</small>
          </span>
        </Link>

        <div className="admin-sidebar-label">Workspace</div>
        <nav className="admin-sidebar-nav" aria-label="Admin navigation">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/admin"
                ? pathname === href
                : pathname.startsWith(href);

            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={`admin-nav-link${active ? " active" : ""}`}
                href={href}
                key={href}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <Link className="admin-store-link" href="/">
            <span>View storefront</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <AccountActions />
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            <span>Store</span>
            <span aria-hidden="true">/</span>
            <strong>{currentPage}</strong>
          </div>
          <span className="admin-topbar-label">Store administration</span>
        </header>
        {children}
      </div>
    </div>
  );
}
