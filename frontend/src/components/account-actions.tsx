"use client";

import { useState } from "react";
import { LogIn, LogOut, UserPlus, X } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { AuthForm } from "@/components/auth-form";
import { supabase } from "@/lib/supabase";

type DialogMode = "login" | "register" | "logout" | null;

export function AccountActions() {
  const { session } = useAuth();
  const [dialog, setDialog] = useState<DialogMode>(null);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  async function signOut() {
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    setWorking(true);
    setError("");
    const { error: signOutError } = await supabase.auth.signOut();
    setWorking(false);
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    setDialog(null);
  }

  return (
    <>
      {session ? (
        <button className="nav-action" type="button" onClick={() => setDialog("logout")}>
          <LogOut size={16} aria-hidden="true" />
          Logout
        </button>
      ) : (
        <>
          <button className="nav-action" type="button" onClick={() => setDialog("login")}>
            <LogIn size={16} aria-hidden="true" />
            Login
          </button>
          <button className="nav-action nav-action-primary" type="button" onClick={() => setDialog("register")}>
            <UserPlus size={16} aria-hidden="true" />
            Register
          </button>
        </>
      )}

      {dialog ? (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDialog(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setDialog(null);
          }}
        >
          <section className="account-dialog" role="dialog" aria-modal="true" aria-labelledby="account-dialog-title">
            <button
              className="modal-close"
              type="button"
              aria-label="Close dialog"
              onClick={() => setDialog(null)}
            >
              <X size={20} aria-hidden="true" />
            </button>
            {dialog === "logout" ? (
              <div className="logout-dialog">
                <p className="eyebrow">Your account</p>
                <h2 id="account-dialog-title">Log out?</h2>
                <p>You will need to sign in again to manage your cart and orders.</p>
                {error ? <p className="dialog-error">{error}</p> : null}
                <div className="dialog-actions">
                  <button className="secondary-button" type="button" onClick={() => setDialog(null)}>
                    Stay signed in
                  </button>
                  <button className="danger-button" type="button" disabled={working} onClick={signOut}>
                    {working ? "Logging out..." : "Log out"}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="visually-hidden" id="account-dialog-title">
                  {dialog === "login" ? "Login" : "Register"}
                </h2>
                <AuthForm
                  key={dialog}
                  initialMode={dialog === "login" ? "signin" : "signup"}
                  isModal
                  onSuccess={() => setDialog(null)}
                />
              </>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
