"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { apiRequest, formatRwf, type Cart, type Order } from "@/lib/api";

export function CartContent({ onClose }: { onClose?: () => void }) {
  const {
    session,
    loading: authLoading,
    refreshCartCount,
    openAuthDialog,
  } = useAuth();
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const load = useCallback(async () => {
    if (!session) return;
    try {
      setCart(await apiRequest<Cart>("/cart/", session.access_token));
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load cart.");
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!session) return;
    let ignore = false;

    apiRequest<Cart>("/cart/", session.access_token)
      .then((nextCart) => {
        if (!ignore) {
          setCart(nextCart);
          setMessage("");
        }
      })
      .catch((error: unknown) => {
        if (!ignore) {
          setMessage(
            error instanceof Error ? error.message : "Could not load cart.",
          );
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [session]);

  async function updateQty(itemId: number, qty: number) {
    if (!session) return;
    try {
      await apiRequest(`/cart/items/${itemId}/`, session.access_token, "PATCH", { qty });
      await load();
      await refreshCartCount();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update quantity.");
    }
  }

  async function removeItem(itemId: number) {
    if (!session) return;
    try {
      await apiRequest(`/cart/items/${itemId}/`, session.access_token, "DELETE");
      await load();
      await refreshCartCount();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove item.");
    }
  }

  async function checkout() {
    if (!session) return;
    try {
      const order = await apiRequest<Order>(
        "/checkout/",
        session.access_token,
        "POST",
      );
      await refreshCartCount();
      if (onClose) {
        setCart(null);
        setMessage("");
        setCompletedOrder(order);
      } else {
        router.push(`/orders/${order.id}`);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Checkout failed.");
    }
  }

  if (authLoading) return <p className="status">Loading account...</p>;
  if (!session) {
    return (
      <div className="cart-sign-in">
        <p>Sign in to view your cart.</p>
        <button
          type="button"
          onClick={() => {
            onClose?.();
            openAuthDialog("login");
          }}
        >
          Sign in
        </button>
      </div>
    );
  }

  const total = cart?.items.reduce(
    (sum, item) => sum + Number(item.book.price) * item.qty,
    0,
  ) ?? 0;

  return (
    <div className="cart-content">
      {completedOrder ? (
        <section className="checkout-success" aria-live="polite">
          <p className="eyebrow">Checkout complete</p>
          <h3>Thank you for your order</h3>
          <p>Order #{completedOrder.id} was placed successfully.</p>
          <strong>Total: {formatRwf(completedOrder.total)}</strong>
          <Link href={`/orders/${completedOrder.id}`} onClick={onClose}>
            View order details
          </Link>
          {onClose ? (
            <button
              type="button"
              className="text-button"
              onClick={onClose}
            >
              Continue browsing
            </button>
          ) : null}
        </section>
      ) : (
        <>
          {loading ? <p className="status">Loading cart...</p> : null}
          {message ? <p className="status error">{message}</p> : null}
          {cart?.items.length ? (
            <>
              <div className="cart-list">
                {cart.items.map((item) => (
                  <article className="cart-row" key={item.id}>
                    <div className="cart-item-info">
                      <div>
                        <h2>{item.book.title}</h2>
                        <p>{item.book.author}</p>
                      </div>
                      <strong>{formatRwf(Number(item.book.price) * item.qty)}</strong>
                    </div>
                    <div className="cart-item-controls">
                      <label>
                        Qty
                        <input
                          type="number"
                          min="1"
                          max={item.book.stock}
                          value={item.qty}
                          onChange={(event) =>
                            updateQty(item.id, Number(event.target.value))
                          }
                        />
                      </label>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => removeItem(item.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <div className="cart-summary">
                <strong>Total: {formatRwf(total)}</strong>
                <button type="button" onClick={checkout}>Complete checkout</button>
              </div>
            </>
          ) : cart && !loading ? (
            <p className="status">Your cart is empty.</p>
          ) : null}
        </>
      )}
    </div>
  );
}
