"use client";

import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import { ChevronDown, LogIn, LogOut, UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { AuthForm } from "@/components/auth-form";
import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { supabase } from "@/lib/supabase";

type DialogMode = "login" | "register" | "logout" | null;

function getMetadataString(user: User, key: string) {
  const value = user.user_metadata[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function getDisplayName(user: User) {
  return (
    getMetadataString(user, "full_name") ??
    getMetadataString(user, "name") ??
    user.email?.split("@")[0] ??
    "Account"
  );
}

function getAvatarUrl(user: User) {
  const value =
    getMetadataString(user, "avatar_url") ?? getMetadataString(user, "picture");
  if (!value) return undefined;

  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function AccountActions() {
  const router = useRouter();
  const { session } = useAuth();
  const user = session?.user;
  const displayName = user ? getDisplayName(user) : "";
  const avatarUrl = user ? getAvatarUrl(user) : undefined;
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
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        setError(signOutError.message);
        return;
      }
      setDialog(null);
      router.replace("/");
    } catch (signOutError) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : "Could not log out.",
      );
    } finally {
      setWorking(false);
    }
  }

  return (
    <>
      {user ? (
        <DropdownMenu
          label={`Account menu for ${displayName}`}
          trigger={
            <span className="account-trigger">
              <Avatar
                key={avatarUrl ?? "fallback"}
                name={displayName}
                src={avatarUrl}
              />
              <span className="account-trigger-name">{displayName}</span>
              <ChevronDown size={16} aria-hidden="true" />
            </span>
          }
        >
          <div className="account-dropdown-user">
            <strong>{displayName}</strong>
            {user.email ? <span>{user.email}</span> : null}
          </div>
          <div className="account-dropdown-separator" />
          <button
            className="account-dropdown-item"
            type="button"
            disabled={working}
            onClick={() => setDialog("logout")}
          >
            <LogOut size={16} aria-hidden="true" />
            Log out
          </button>
        </DropdownMenu>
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
