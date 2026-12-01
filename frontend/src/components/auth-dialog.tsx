"use client";

import { X } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { useAuth } from "@/components/auth-provider";

export function AuthDialog() {
  const { authDialog, closeAuthDialog } = useAuth();

  if (!authDialog) return null;
  const activeDialog = authDialog;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeAuthDialog();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") closeAuthDialog();
      }}
    >
      <section
        className="account-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-dialog-title"
      >
        <button
          className="modal-close"
          type="button"
          aria-label="Close dialog"
          onClick={closeAuthDialog}
        >
          <X size={20} aria-hidden="true" />
        </button>
        <h2 className="visually-hidden" id="account-dialog-title">
          {activeDialog.mode === "login" ? "Login" : "Register"}
        </h2>
        <AuthForm
          key={activeDialog.mode}
          initialMode={activeDialog.mode === "login" ? "signin" : "signup"}
          isModal
          returnTo={activeDialog.returnTo}
        />
      </section>
    </div>
  );
}
