"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { ProtectedPage } from "@/components/protected-page";
import { apiRequest, formatRwf, type Order } from "@/lib/api";

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { session } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!session) return;
    params
      .then(({ id }) =>
        apiRequest<Order>(`/orders/${id}/`, session.access_token),
      )
      .then(setOrder)
      .catch((error: Error) => setMessage(error.message));
  }, [session, params]);

  return (
    <ProtectedPage>
      <main className="content-page">
        {order ? (
          <>
            <p className="eyebrow">Order #{order.id}</p>
            <h1>{order.status}</h1>
            <div className="order-items">
              {order.items.map((item) => (
                <article className="order-item" key={item.id}>
                  <div>
                    <h2>{item.title_snapshot}</h2>
                    <p>by {item.author_snapshot}</p>
                  </div>
                  <span>Qty {item.qty}</span>
                  <strong>
                    {formatRwf(Number(item.price_snapshot) * item.qty)}
                  </strong>
                </article>
              ))}
            </div>
            <p className="order-total">
              Total: {formatRwf(order.total)}
            </p>
          </>
        ) : (
          <p className="status">{message || "Loading order..."}</p>
        )}
      </main>
    </ProtectedPage>
  );
}
