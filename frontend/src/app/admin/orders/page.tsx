"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { AdminGate } from "@/components/admin-gate";
import { apiRequest, formatRwf, type Order, type PaginatedResponse } from "@/lib/api";

const statuses = ["pending", "paid", "processing", "shipped", "completed", "cancelled"];

export default function AdminOrdersPage() {
  const { session } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    if (!session) return;
    try {
      const data = await apiRequest<PaginatedResponse<Order>>("/orders/", session.access_token);
      setOrders(data.results);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load orders.");
    }
  }

  useEffect(() => {
    if (!session) return;
    let ignore = false;

    apiRequest<PaginatedResponse<Order>>("/orders/", session.access_token)
      .then((data) => {
        if (!ignore) setOrders(data.results);
      })
      .catch((error: Error) => {
        if (!ignore) setMessage(error.message);
      });

    return () => {
      ignore = true;
    };
  }, [session]);

  async function updateStatus(order: Order, status: string) {
    if (!session) return;
    try {
      await apiRequest(`/orders/${order.id}/`, session.access_token, "PATCH", { status });
      await load();
      setMessage(`Order #${order.id} updated.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update order.");
    }
  }

  return (
    <AdminGate>
      <main className="content-page admin-page">
        <p className="eyebrow">Fulfillment</p>
        <h1>Orders</h1>
        {message ? <p className="status">{message}</p> : null}
        {orders.length ? (
          <div className="admin-order-list">
            {orders.map((order) => (
              <article className="admin-order-row" key={order.id}>
                <div>
                  <strong>Order #{order.id}</strong>
                  <span>{new Date(order.created_at).toLocaleString()}</span>
                </div>
                <strong>{formatRwf(order.total)}</strong>
                <label>Status
                  <select value={order.status} onChange={(event) => updateStatus(order, event.target.value)}>
                    {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </label>
              </article>
            ))}
          </div>
        ) : (
          <p className="status">No orders found.</p>
        )}
      </main>
    </AdminGate>
  );
}
