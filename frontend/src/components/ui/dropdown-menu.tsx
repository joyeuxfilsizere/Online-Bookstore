"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function DropdownMenu({
  label,
  trigger,
  children,
  onClose,
}: {
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  onClose?: () => void;
}) {
  const menuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function closeMenu() {
      if (!menuRef.current?.open) return;
      menuRef.current.open = false;
      onClose?.();
    }

    function closeOnOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        menuRef.current?.open &&
        !menuRef.current.contains(event.target)
      ) {
        closeMenu();
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !menuRef.current?.open) return;
      closeMenu();
      menuRef.current.querySelector("summary")?.focus();
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  return (
    <details className="account-dropdown" ref={menuRef}>
      <summary className="account-dropdown-trigger" aria-label={label}>
        {trigger}
      </summary>
      <div
        className="account-dropdown-content"
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest("a, button")
          ) {
            if (menuRef.current) menuRef.current.open = false;
          }
        }}
      >
        {children}
      </div>
    </details>
  );
}
