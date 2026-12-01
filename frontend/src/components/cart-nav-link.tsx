"use client";

import { ShoppingBag } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

export function CartNavLink({ onOpen }: { onOpen?: () => void }) {
  const {
    cartCount,
    cartCountError,
    cartDrawerOpen,
    openCartDrawer,
  } = useAuth();

  return (
    <>
      <button
        type="button"
        className="nav-cart"
        aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
        aria-controls="cart-drawer"
        aria-expanded={cartDrawerOpen}
        onClick={() => {
          onOpen?.();
          openCartDrawer();
        }}
      >
        <ShoppingBag size={16} aria-hidden="true" />
        Cart
        {cartCount > 0 ? (
          <span className="cart-count" aria-hidden="true">{cartCount}</span>
        ) : null}
      </button>
      {cartCountError ? (
        <span className="cart-count-error" role="status" title={cartCountError}>
          Count unavailable
        </span>
      ) : null}
    </>
  );
}
