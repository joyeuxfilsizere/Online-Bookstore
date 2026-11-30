"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { AdminGate } from "@/components/admin-gate";
import { apiRequest, formatRwf, type Order, type PaginatedResponse } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PackageCheck } from "lucide-react";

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
      <main className="admin-content">
        <div className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">Fulfillment</p>
            <h1>Orders</h1>
            <p className="admin-page-description">
              Review purchases and keep each order moving.
            </p>
          </div>
        </div>
        {message ? <p className="admin-alert" role="status">{message}</p> : null}
        <Card className="admin-panel admin-management-card">
          <CardHeader className="admin-panel-header">
            <div>
              <CardTitle><PackageCheck size={18} aria-hidden="true" /> All orders</CardTitle>
              <CardDescription>Update order status as you fulfill purchases.</CardDescription>
            </div>
            <span className="admin-count-badge">{orders.length} orders</span>
          </CardHeader>
          <CardContent>
            {orders.length ? (
              <div className="admin-table-scroll">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th scope="col">Order</th>
                      <th scope="col">Placed</th>
                      <th scope="col">Total</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <th scope="row">#{order.id}</th>
                        <td>{new Date(order.created_at).toLocaleString()}</td>
                        <td>{formatRwf(order.total)}</td>
                        <td>
                          <label className="visually-hidden" htmlFor={`order-status-${order.id}`}>
                            Update status for order #{order.id}
                          </label>
                          <select
                            className="admin-order-select"
                            id={`order-status-${order.id}`}
                            value={order.status}
                            onChange={(event) => updateStatus(order, event.target.value)}
                          >
                            {statuses.map((status) => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="admin-empty-state">No orders found yet.</p>
            )}
          </CardContent>
        </Card>
      </main>
    </AdminGate>
  );
}
