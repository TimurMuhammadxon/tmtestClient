import { useEffect, useState, type ReactNode } from "react";
import { RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { router } from "@/router";
import { authApi } from "@/api/auth";
import { useAuthStore } from "@/store/auth";
import { useLanguageStore } from "@/store/language";
import { useTranslation } from "@/lib/i18n";
import { ensureValidSession } from "@/lib/session";

const GOOGLE_CLIENT_ID = "1074843019354-g7erdamv4pr2r3mvcd1ko7v0m1cqh4b6.apps.googleusercontent.com";

declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        initData: string;
        ready(): void;
        expand?(): void;
        requestFullscreen?(): void;
        platform?: string;
        initDataUnsafe?: { start_param?: string };
        onEvent?(event: string, cb: () => void): void;
        offEvent?(event: string, cb: () => void): void;
        BackButton?: {
          show(): void;
          hide(): void;
          onClick(cb: () => void): void;
          offClick(cb: () => void): void;
          isVisible?: boolean;
        };
        enableClosingConfirmation?(): void;
        disableClosingConfirmation?(): void;
        requestContact?(callback: (shared: boolean) => void): void;
        showConfirm?(message: string, cb: (confirmed: boolean) => void): void;
        close?(): void;
      };
    };
  }
}


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000,
      // Free inactive query data sooner — the Telegram WebView is memory-constrained
      // and Android evicts it under pressure. Don't hoard big payloads once unviewed.
      gcTime: 3 * 60 * 1000,
      // Resume is handled explicitly by SessionRevalidator (token first, then refetch),
      // so we disable the default focus storm that fired many requests before refresh.
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
  },
});

// On return from background (an hour idle is fine), make sure the session is
// valid *before* any query refetches, then revalidate data. Never hangs:
// refresh is single-flight and falls back to Telegram initData re-login.
function SessionRevalidator() {
  useEffect(() => {
    let running = false;
    const revalidate = async () => {
      if (running) return;
      if (document.visibilityState !== "visible") return;
      if (!useAuthStore.getState().refreshToken && !window.Telegram?.WebApp?.initData) return;
      running = true;
      try {
        const token = await ensureValidSession();
        if (token) queryClient.invalidateQueries();
      } finally {
        running = false;
      }
    };

    document.addEventListener("visibilitychange", revalidate);
    window.addEventListener("focus", revalidate);
    const tg = window.Telegram?.WebApp;
    tg?.onEvent?.("activated", revalidate);

    return () => {
      document.removeEventListener("visibilitychange", revalidate);
      window.removeEventListener("focus", revalidate);
      tg?.offEvent?.("activated", revalidate);
    };
  }, []);
  return null;
}

// Telegram WebView often freezes after the app sits in the background for a while
// (the OS suspends it). When we come back after a long idle, do a clean reload
// instead of leaving a dead/frozen screen. AttemptPage persists its position so a
// reload mid-test resumes on the same question.
function IdleReloader() {
  useEffect(() => {
    const RELOAD_AFTER_MS = 90_000;
    let hiddenAt: number | null = null;

    const onHide = () => { if (hiddenAt === null) hiddenAt = Date.now(); };
    const onShow = () => {
      if (document.visibilityState !== "visible") return;
      if (hiddenAt !== null && Date.now() - hiddenAt > RELOAD_AFTER_MS) {
        window.location.reload();
        return;
      }
      hiddenAt = null;
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") onHide();
      else onShow();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onHide);
    const tg = window.Telegram?.WebApp;
    tg?.onEvent?.("deactivated", onHide);
    tg?.onEvent?.("activated", onShow);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onHide);
      tg?.offEvent?.("deactivated", onHide);
      tg?.offEvent?.("activated", onShow);
    };
  }, []);
  return null;
}

function TelegramAutoLogin({ children }: { children: ReactNode }) {
  const setTokens = useAuthStore((s) => s.setTokens);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    const initData = tg?.initData;

    // Enlarge the mini app: full height everywhere; on desktop clients request
    // fullscreen so it opens at a browser-like size instead of a narrow column.
    tg?.expand?.();
    const desktop =
      tg?.platform === "tdesktop" ||
      tg?.platform === "macos" ||
      tg?.platform === "web" ||
      tg?.platform === "weba";
    if (desktop) {
      try {
        tg?.requestFullscreen?.();
      } catch {
        /* older client without fullscreen support */
      }
    }

    if (!initData || isAuthenticated()) {
      tg?.ready();
      setReady(true);
      return;
    }

    authApi
      .telegramLogin(initData)
      .then((res) => setTokens(res.accessToken, res.refreshToken))
      .catch(() => {})
      .finally(() => {
        tg?.ready();
        setReady(true);
      });
  }, []);

  if (!ready) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--app-bg)",
      }}>
        <div style={{
          width: "32px",
          height: "32px",
          border: "2px solid var(--app-line)",
          borderTopColor: "var(--app-teal)",
          borderRadius: "50%",
          animation: "spin 0.8s linear infinite",
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Inside Telegram, require a shared phone number before using the app.
  const tg = window.Telegram?.WebApp;
  const inTelegram = !!tg?.platform && tg.platform !== "unknown";
  if (inTelegram && isAuthenticated() && !user?.phone) {
    return <TelegramPhoneGate />;
  }

  return <>{children}</>;
}

// Telegram-only gate: asks the user to share their contact, then polls the
// backend (re-login refreshes the JWT) until the phone number appears.
function TelegramPhoneGate() {
  const t = useTranslation();
  const setTokens = useAuthStore((s) => s.setTokens);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState(false);

  const pollForPhone = () => {
    const initData = window.Telegram?.WebApp?.initData;
    if (!initData) { setWaiting(false); setError(true); return; }
    let tries = 0;
    const tick = async () => {
      tries++;
      try {
        const res = await authApi.telegramLogin(initData);
        setTokens(res.accessToken, res.refreshToken);
        if (useAuthStore.getState().user?.phone) return; // done → parent re-renders
      } catch { /* retry */ }
      if (tries >= 15) { setWaiting(false); setError(true); return; }
      setTimeout(tick, 1500);
    };
    tick();
  };

  const onShare = () => {
    const wa = window.Telegram?.WebApp;
    if (!wa?.requestContact) { setError(true); return; }
    setError(false);
    setWaiting(true);
    wa.requestContact((shared) => {
      if (!shared) { setWaiting(false); setError(true); return; }
      pollForPhone();
    });
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, background: "var(--app-bg)", color: "var(--app-ink)", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: 360, textAlign: "center", background: "var(--app-surface)", border: "1px solid var(--app-line)", borderRadius: 20, padding: "32px 24px", boxShadow: "var(--app-shadow)" }}>
        <div style={{ fontSize: 44, marginBottom: 12 }}>📱</div>
        <h1 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 800, letterSpacing: "-.02em" }}>{t.sharePhoneTitle}</h1>
        <p style={{ margin: "0 0 22px", fontSize: 14, color: "var(--app-muted)", lineHeight: 1.5 }}>{t.sharePhoneDesc}</p>

        {waiting ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div style={{ width: 28, height: 28, border: "2px solid var(--app-line)", borderTopColor: "var(--app-teal)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
            <span style={{ fontSize: 13, color: "var(--app-muted)" }}>{t.sharePhoneWait}</span>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        ) : (
          <button onClick={onShare} style={{ width: "100%", minHeight: 50, border: 0, borderRadius: 14, cursor: "pointer", background: "linear-gradient(92deg,var(--app-teal),var(--app-blue))", color: "var(--app-cta-ink)", fontSize: 16, fontWeight: 800, fontFamily: "inherit", boxShadow: "var(--app-cta-shadow)" }}>
            {error ? t.sharePhoneRetry : t.sharePhoneBtn}
          </button>
        )}
      </div>
    </div>
  );
}

function LanguageSync() {
  const lang = useLanguageStore((s) => s.lang);
  useEffect(() => {
    queryClient.invalidateQueries();
  }, [lang]);
  return null;
}

export default function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <QueryClientProvider client={queryClient}>
        <LanguageSync />
        <SessionRevalidator />
        <IdleReloader />
        <TelegramAutoLogin>
          <RouterProvider router={router} />
        </TelegramAutoLogin>
      </QueryClientProvider>
    </GoogleOAuthProvider>
  );
}
