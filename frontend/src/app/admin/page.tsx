"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { AdminGate } from "@/components/admin-gate";
import { apiRequest, formatRwf, type AdminAnalytics } from "@/lib/api";
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  BookOpen,
  Layers3,
  PackagePlus,
  ShoppingCart,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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

  const maxStatusCount = Math.max(
    1,
    ...(analytics?.status_counts.map((item) => item.count) ?? []),
  );

  return (
    <AdminGate>
      <main className="admin-content">
        <div className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">Overview</p>
            <h1>Store dashboard</h1>
            <p className="admin-page-description">
              A clear view of your bookstore&apos;s performance and daily operations.
            </p>
          </div>
          <Link className="admin-button" href="/admin/books">
            <PackagePlus size={17} aria-hidden="true" />
            Add a book
          </Link>
        </div>

        {message ? (
          <p className="admin-alert" role="alert">{message}</p>
        ) : null}

        {analytics ? (
          <>
            <section className="admin-stat-grid" aria-label="Store metrics">
              <Card className="admin-stat-card">
                <CardHeader>
                  <span className="admin-stat-label">Total revenue</span>
                  <span className="admin-stat-icon admin-stat-icon-green">
                    <Banknote size={19} aria-hidden="true" />
                  </span>
                </CardHeader>
                <CardContent>
                  <strong>{formatRwf(analytics.revenue)}</strong>
                  <span className="admin-stat-note">Across all orders</span>
                </CardContent>
              </Card>
              <Card className="admin-stat-card">
                <CardHeader>
                  <span className="admin-stat-label">Orders</span>
                  <span className="admin-stat-icon admin-stat-icon-blue">
                    <ShoppingCart size={19} aria-hidden="true" />
                  </span>
                </CardHeader>
                <CardContent>
                  <strong>{analytics.order_count}</strong>
                  <span className="admin-stat-note">Total placed</span>
                </CardContent>
              </Card>
              <Card className="admin-stat-card">
                <CardHeader>
                  <span className="admin-stat-label">Books</span>
                  <span className="admin-stat-icon admin-stat-icon-gold">
                    <BookOpen size={19} aria-hidden="true" />
                  </span>
                </CardHeader>
                <CardContent>
                  <strong>{analytics.book_count}</strong>
                  <span className="admin-stat-note">In your catalog</span>
                </CardContent>
              </Card>
              <Card className="admin-stat-card">
                <CardHeader>
                  <span className="admin-stat-label">Categories</span>
                  <span className="admin-stat-icon admin-stat-icon-violet">
                    <Layers3 size={19} aria-hidden="true" />
                  </span>
                </CardHeader>
                <CardContent>
                  <strong>{analytics.category_count}</strong>
                  <span className="admin-stat-note">Catalog groups</span>
                </CardContent>
              </Card>
            </section>

            <div className="admin-dashboard-grid">
              <Card className="admin-panel">
                <CardHeader>
                  <div>
                    <CardTitle>Orders by status</CardTitle>
                    <CardDescription>
                      Current order volume across each stage.
                    </CardDescription>
                  </div>
                  <span className="admin-panel-icon">
                    <ShoppingCart size={18} aria-hidden="true" />
                  </span>
                </CardHeader>
                <CardContent>
                  {analytics.status_counts.length ? (
                    <div className="admin-status-list">
                      {analytics.status_counts.map((item) => (
                        <div className="admin-status-item" key={item.status}>
                          <div className="admin-status-item-heading">
                            <span>{item.status}</span>
                            <strong>{item.count}</strong>
                          </div>
                          <div className="admin-status-track" aria-hidden="true">
                            <span
                              style={{
                                width: `${(item.count / maxStatusCount) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="admin-empty-state">No orders to report yet.</p>
                  )}
                </CardContent>
              </Card>

              <Card className="admin-panel">
                <CardHeader>
                  <div>
                    <CardTitle>Low stock</CardTitle>
                    <CardDescription>
                      Books that may need replenishing.
                    </CardDescription>
                  </div>
                  <span className="admin-panel-icon admin-panel-icon-warning">
                    <AlertTriangle size={18} aria-hidden="true" />
                  </span>
                </CardHeader>
                <CardContent>
                  {analytics.low_stock.length ? (
                    <div className="admin-low-stock-list">
                      {analytics.low_stock.map((book) => (
                        <div className="admin-low-stock-item" key={book.id}>
                          <div className="admin-low-stock-book">
                            <strong>{book.title}</strong>
                            <span>{book.category__name}</span>
                          </div>
                          <span className="admin-stock-badge">
                            {book.stock} left
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="admin-empty-state">
                      Inventory looks healthy. No low-stock books.
                    </p>
                  )}
                  <Link className="admin-card-link" href="/admin/books">
                    Manage catalog
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                </CardContent>
              </Card>
            </div>

            <Card className="admin-quick-actions">
              <div>
                <span className="admin-quick-icon">
                  <BookOpen size={18} aria-hidden="true" />
                </span>
                <div>
                  <strong>Keep your store up to date</strong>
                  <p>Add new titles or review incoming orders.</p>
                </div>
              </div>
              <div className="admin-quick-links">
                <Link href="/admin/books">Manage books <ArrowUpRight size={15} aria-hidden="true" /></Link>
                <Link href="/admin/orders">Review orders <ArrowUpRight size={15} aria-hidden="true" /></Link>
              </div>
            </Card>
          </>
        ) : !message ? (
          <div className="admin-loading">
            <span className="admin-spinner" aria-hidden="true" />
            Loading store insights...
          </div>
        ) : null}
      </main>
    </AdminGate>
  );
}
