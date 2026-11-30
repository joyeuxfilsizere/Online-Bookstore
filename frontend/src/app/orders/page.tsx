"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { ProtectedPage } from "@/components/protected-page";
import { apiRequest, formatRwf, type Order, type PaginatedResponse } from "@/lib/api";

export default function OrdersPage() {
  const { session } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!session) return;
    apiRequest<PaginatedResponse<Order>>("/orders/", session.access_token)
      .then((data) => setOrders(data.results))
      .catch((error: Error) => setMessage(error.message));
  }, [session]);

  return (
    <ProtectedPage>
      <main className="content-page">
        <h1>Order history</h1>
        {message ? <p className="status error">{message}</p> : null}
        {orders.length ? (
          <div className="order-list">
            {orders.map((order) => (
              <article className="order-card" key={order.id}>
                <div>
                  <span>Order #{order.id}</span>
                  <strong>{order.status}</strong>
                </div>
                <div>
                  <strong>{formatRwf(order.total)}</strong>
                  <Link href={`/orders/${order.id}`}>View details</Link>
                </div>
              </article>
            ))}
          </div>
        ) : !message ? (
          <p className="status">No orders yet.</p>
        ) : null}
      </main>
    </ProtectedPage>
  );
}
