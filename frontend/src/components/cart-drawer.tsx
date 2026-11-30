"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { CartContent } from "@/components/cart-content";
import { useAuth } from "@/components/auth-provider";

export function CartDrawer() {
  const { cartDrawerOpen, closeCartDrawer, cartCount } = useAuth();

  useEffect(() => {
    if (!cartDrawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCartDrawer();
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [cartDrawerOpen, closeCartDrawer]);

  if (!cartDrawerOpen) return null;

  return (
    <div
      className="cart-drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeCartDrawer();
      }}
    >
      <aside
        id="cart-drawer"
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
      >
        <header className="cart-drawer-header">
          <h2 id="cart-drawer-title">
            Your cart <span>({cartCount})</span>
          </h2>
          <button
            type="button"
            className="cart-drawer-close"
            aria-label="Close cart"
            onClick={closeCartDrawer}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="cart-drawer-body">
          <CartContent onClose={closeCartDrawer} />
        </div>
      </aside>
    </div>
  );
}
