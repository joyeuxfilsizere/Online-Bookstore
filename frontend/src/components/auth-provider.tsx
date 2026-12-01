"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { Session, User } from "@supabase/supabase-js";
import { apiRequest, type Cart, type Profile } from "@/lib/api";
import {
  AUTH_RETURN_TO_KEY,
  getSafeReturnPath,
} from "@/lib/auth-redirect";
import { supabase } from "@/lib/supabase";

function getCartCount(accessToken: string) {
  return apiRequest<Cart>("/cart/", accessToken).then((cart) =>
    cart.items.reduce((total, item) => total + item.qty, 0),
  );
}

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  cartCount: number;
  cartCountError: string;
  refreshCartCount: () => Promise<void>;
  profile: Profile | null;
  profileLoading: boolean;
  profileError: string;
  authDialog: { mode: "login" | "register"; returnTo: string } | null;
  openAuthDialog: (
    mode: "login" | "register",
    returnTo?: string,
  ) => void;
  closeAuthDialog: () => void;
  cartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
};

type ProfileState = {
  userId: string;
  profile?: Profile;
  error?: string;
};

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  loading: true,
  cartCount: 0,
  cartCountError: "",
  refreshCartCount: async () => {},
  profile: null,
  profileLoading: false,
  profileError: "",
  authDialog: null,
  openAuthDialog: () => {},
  closeAuthDialog: () => {},
  cartDrawerOpen: false,
  openCartDrawer: () => {},
  closeCartDrawer: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [cartCount, setCartCount] = useState(0);
  const [cartCountError, setCartCountError] = useState("");
  const [profileState, setProfileState] = useState<ProfileState | null>(null);
  const [authDialog, setAuthDialog] =
    useState<AuthContextValue["authDialog"]>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const cartRequestId = useRef(0);
  const currentProfileState =
    session && profileState?.userId === session.user.id ? profileState : null;
  const profile = currentProfileState?.profile ?? null;
  const profileLoading = Boolean(session && !currentProfileState);
  const profileError = currentProfileState?.error ?? "";

  const openAuthDialog = useCallback(
    (mode: "login" | "register", returnTo?: string) => {
      const currentPath =
        typeof window === "undefined"
          ? "/"
          : `${window.location.pathname}${window.location.search}`;
      const origin =
        typeof window === "undefined" ? "http://localhost" : window.location.origin;
      setAuthDialog({
        mode,
        returnTo: getSafeReturnPath(returnTo ?? currentPath, origin),
      });
    },
    [],
  );
  const closeAuthDialog = useCallback(() => setAuthDialog(null), []);
  const openCartDrawer = useCallback(() => setCartDrawerOpen(true), []);
  const closeCartDrawer = useCallback(() => setCartDrawerOpen(false), []);

  const refreshCartCount = useCallback(async () => {
    if (!session) return;

    const requestId = ++cartRequestId.current;
    try {
      const count = await getCartCount(session.access_token);
      if (requestId !== cartRequestId.current) return;
      setCartCount(count);
      setCartCountError("");
    } catch (error) {
      if (requestId !== cartRequestId.current) return;
      setCartCountError(
        error instanceof Error ? error.message : "Could not load cart count.",
      );
    }
  }, [session]);

  useEffect(() => {
    if (!session) return;

    let ignore = false;
    apiRequest<Profile>("/profile/", session.access_token)
      .then((nextProfile) => {
        if (!ignore) {
          setProfileState({
            userId: session.user.id,
            profile: nextProfile,
          });
        }
      })
      .catch((error: unknown) => {
        if (!ignore) {
          setProfileState({
            userId: session.user.id,
            error:
              error instanceof Error
                ? error.message
                : "Could not load account.",
          });
        }
      });

    return () => {
      ignore = true;
    };
  }, [session]);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
      if (!nextSession) {
        setProfileState(null);
        cartRequestId.current += 1;
        setCartCount(0);
        setCartCountError("");
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    const requestId = ++cartRequestId.current;
    getCartCount(session.access_token)
      .then((count) => {
        if (requestId !== cartRequestId.current) return;
        setCartCount(count);
        setCartCountError("");
      })
      .catch((error: unknown) => {
        if (requestId !== cartRequestId.current) return;
        setCartCountError(
          error instanceof Error ? error.message : "Could not load cart count.",
        );
      });
    return () => {
      if (cartRequestId.current === requestId) cartRequestId.current += 1;
    };
  }, [session]);

  useEffect(() => {
    if (loading || !session) return;

    const pendingPath = window.sessionStorage.getItem(AUTH_RETURN_TO_KEY);
    if (!pendingPath) return;

    window.sessionStorage.removeItem(AUTH_RETURN_TO_KEY);
    router.replace(getSafeReturnPath(pendingPath, window.location.origin));
  }, [loading, session, router]);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      cartCount,
      cartCountError,
      refreshCartCount,
      profile,
      profileLoading,
      profileError,
      authDialog,
      openAuthDialog,
      closeAuthDialog,
      cartDrawerOpen,
      openCartDrawer,
      closeCartDrawer,
    }),
    [
      session,
      loading,
      cartCount,
      cartCountError,
      refreshCartCount,
      profile,
      profileLoading,
      profileError,
      authDialog,
      openAuthDialog,
      closeAuthDialog,
      cartDrawerOpen,
      openCartDrawer,
      closeCartDrawer,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
