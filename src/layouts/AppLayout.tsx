import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Sidebar } from "@/components/shared/Sidebar";
import { StudentTopBar } from "@/components/shared/StudentTopBar";
import { BottomNav } from "@/components/shared/BottomNav";
import { Toaster } from "@/components/ui/toaster";
import { usePrefsStore } from "@/store/prefs";
import { useAuthStore } from "@/store/auth";

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const fontScale = usePrefsStore((s) => s.fontScale);
  const isAttempt = location.pathname.startsWith("/attempts/");
  const role = useAuthStore((s) => s.user?.role);
  // Staff get the left sidebar; students AND guests get the top bar.
  const isStaff = !!role && ["Teacher", "Admin", "SuperAdmin", "Owner"].includes(role);

  // Telegram back-button behaviour: on inner pages the hardware/Telegram back
  // navigates one step back (toward the dashboard) instead of closing the app;
  // on the dashboard itself it hides the arrow and asks before the app closes.
  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    // Only inside the Telegram client. A plain browser (even with the SDK script
    // loaded) reports platform "unknown"; initData can be empty on some launch
    // entry points, so gate on platform instead.
    if (!tg?.BackButton || !tg.platform || tg.platform === "unknown") return;

    if (location.pathname === "/dashboard" || location.pathname === "/") {
      tg.BackButton.hide();
      tg.enableClosingConfirmation?.();
      return;
    }

    tg.disableClosingConfirmation?.();
    const goBack = () => navigate(-1);
    tg.BackButton.onClick(goBack);
    tg.BackButton.show();
    return () => tg.BackButton?.offClick(goBack);
  }, [location.pathname, navigate]);

  // Telegram deep-link: opening via a test-link (start_param) → go to that link once.
  useEffect(() => {
    const sp = window.Telegram?.WebApp?.initDataUnsafe?.start_param;
    if (sp && !sessionStorage.getItem("tg_start_handled")) {
      sessionStorage.setItem("tg_start_handled", "1");
      navigate(`/t/${sp}`, { replace: true });
    }
  }, [navigate]);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop sidebar — staff only (students & guests get a top bar) */}
      {!isAttempt && isStaff && (
        <div className="hidden md:flex flex-shrink-0">
          <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
        </div>
      )}

      {/* Main column */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Desktop top bar for students & guests — replaces the sidebar */}
        {!isAttempt && !isStaff && (
          <div className="hidden md:block flex-shrink-0">
            <StudentTopBar />
          </div>
        )}

        {/* Page content — user-adjustable text/zoom scale */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6" style={{ zoom: fontScale }}>
          <Outlet />
        </main>

        {/* Mobile bottom navigation — hidden during test */}
        {!isAttempt && <BottomNav />}
      </div>

      <Toaster />
    </div>
  );
}
