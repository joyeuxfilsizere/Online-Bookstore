"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { AdminGate } from "@/components/admin-gate";
import { apiRequest, formatRwf, type AdminAnalytics } from "@/lib/api";
import { AlertTriangle, Banknote, BookOpen, Layers3, ShoppingCart } from "lucide-react";

export default function AdminDashboardPage() {
  const { session } = useAuth();
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!session) return;
    let ignore = false;
    apiRequest<AdminAnalytics>("/admin/analytics/", session.access_token)
      .then((data) => {
        if (!ignore) setAnalytics(data);
      })
      .catch((error: Error) => {
        if (!ignore) setMessage(error.message);
      });
    return () => {
      ignore = true;
    };
  }, [session]);

  return (
    <AdminGate>
      <main className="content-page admin-page">
        <p className="eyebrow">Administration</p>
        <h1>Store dashboard</h1>
        {message ? <p className="status error">{message}</p> : null}
        {analytics ? (
          <>
            <section className="metric-grid" aria-label="Store metrics">
              <article><Banknote aria-hidden="true" /><span>Revenue</span><strong>{formatRwf(analytics.revenue)}</strong></article>
              <article><ShoppingCart aria-hidden="true" /><span>Orders</span><strong>{analytics.order_count}</strong></article>
              <article><BookOpen aria-hidden="true" /><span>Books</span><strong>{analytics.book_count}</strong></article>
              <article><Layers3 aria-hidden="true" /><span>Categories</span><strong>{analytics.category_count}</strong></article>
            </section>

            <section className="admin-section">
              <h2>Orders by status</h2>
              <div className="status-list">
                {analytics.status_counts.map((item) => (
                  <div key={item.status}>
                    <span>{item.status}</span>
                    <strong>{item.count}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="admin-section">
              <h2><AlertTriangle size={20} aria-hidden="true" /> Low-stock books</h2>
              {analytics.low_stock.length ? (
                <div className="admin-table">
                  {analytics.low_stock.map((book) => (
                    <div key={book.id}>
                      <strong>{book.title}</strong>
                      <span>{book.category__name}</span>
                      <span>{book.stock} left</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="status">No low-stock books.</p>
              )}
            </section>
          </>
        ) : !message ? (
          <p className="status">Loading analytics...</p>
        ) : null}
      </main>
    </AdminGate>
  );
}
