"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { apiRequest } from "@/lib/api";

export function AddToCart({ bookId, stock }: { bookId: number; stock: number }) {
  const {
    session,
    profile,
    refreshCartCount,
    openCartDrawer,
    openAuthDialog,
  } = useAuth();
  const [message, setMessage] = useState("");

  if (session && profile?.role === "admin") return null;

  async function add() {
    if (!session) {
      setMessage("Sign in to add books.");
      return;
    }
    try {
      await apiRequest(
        "/cart/items/",
        session.access_token,
        "POST",
        { book_id: bookId, qty: 1 },
      );
      await refreshCartCount();
      setMessage("Added to cart");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add the book.");
    }
  }

  return (
    <div className="add-cart">
      {stock > 0 ? (
        <button type="button" onClick={add}>
          Add to cart
        </button>
      ) : (
        <button type="button" disabled>
          Out of stock
        </button>
      )}
      {message ? (
        session ? (
          <button
            className="cart-feedback"
            type="button"
            onClick={openCartDrawer}
          >
            {message}
          </button>
        ) : (
          <button
            className="cart-feedback"
            type="button"
            onClick={() => openAuthDialog("login")}
          >
            {message}
          </button>
        )
      ) : null}
    </div>
  );
}
