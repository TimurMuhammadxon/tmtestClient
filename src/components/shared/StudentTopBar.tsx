import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Settings, LogOut, GraduationCap, Sun, Moon } from "lucide-react";
import { useAuthStore } from "@/store/auth";
import { authApi } from "@/api/auth";
import { useTranslation } from "@/lib/i18n";
import { useLanguageStore, type LangCode } from "@/store/language";
import { usePrefsStore } from "@/store/prefs";
import { SettingsModal } from "@/components/shared/Sidebar";

const LANG_OPTIONS: { code: LangCode; label: string }[] = [
  { code: "uz-latn", label: "UZ" },
  { code: "ru", label: "РУ" },
  { code: "uz-cyrl", label: "ЎЗ" },
];

const menuItem: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left",
  padding: "10px", borderRadius: 9, border: "none", background: "transparent",
  cursor: "pointer", fontFamily: "inherit", fontSize: 13.5, color: "var(--app-ink)",
};

/** Desktop top bar for Student role (replaces the left sidebar). */
export function StudentTopBar() {
  const navigate = useNavigate();
  const { user, clearAuth, refreshToken } = useAuthStore();
  const isAuthed = !!user;
  const t = useTranslation();
  const { lang, setLang } = useLanguageStore();
  const theme = usePrefsStore((s) => s.theme);
  const setTheme = usePrefsStore((s) => s.setTheme);
  const logo = theme === "dark" ? "/pravadrive-logo-horizontal.svg" : "/pravadrive-logo-horizontal-light.svg";

  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const displayName = user?.firstName
    ? `${user.firstName}${user.lastName ? " " + user.lastName : ""}`
    : user?.email?.split("@")[0] ?? "";
  const initials = user?.firstName
    ? user.firstName.slice(0, 1).toUpperCase() + (user.lastName?.slice(0, 1).toUpperCase() ?? "")
    : user?.email?.slice(0, 2).toUpperCase() ?? "U";

  const handleLogout = async () => {
    try { if (refreshToken) await authApi.logout(refreshToken); }
    finally { clearAuth(); navigate("/login"); }
  };

  return (
    <>
      <header
        style={{ background: "var(--app-surface)", borderBottom: "1px solid var(--app-line)", fontFamily: "'Outfit', sans-serif" }}
        className="flex items-center gap-4 h-16 px-5 flex-shrink-0"
      >
        <img
          src={logo}
          alt="pravadrive"
          style={{ height: 44, width: "auto", cursor: "pointer" }}
          onClick={() => navigate("/dashboard")}
        />

        {isAuthed && (
          <NavLink
            to="/progress"
            className="ml-2 rounded-lg text-sm font-semibold transition-colors"
            style={({ isActive }) => ({
              padding: "8px 14px",
              background: isActive ? "hsl(var(--primary) / 0.12)" : "transparent",
              color: isActive ? "var(--app-teal-light)" : "var(--app-muted)",
            })}
          >
            {t.statistics}
          </NavLink>
        )}

        <div className="ml-auto flex items-center gap-2.5">
          {/* Theme toggle — Yorug' / Tungi */}
          <div style={{ display: "flex", gap: 2, padding: 3, borderRadius: 999, background: "var(--app-surface-2)", border: "1px solid var(--app-line)" }}>
            <button
              onClick={() => setTheme("light")}
              title={t.themeLight}
              style={{ border: "none", cursor: "pointer", borderRadius: 999, padding: "6px 10px", display: "grid", placeItems: "center", background: theme !== "dark" ? "var(--app-teal)" : "transparent", color: theme !== "dark" ? "var(--app-cta-ink)" : "var(--app-muted)" }}
            >
              <Sun className="h-4 w-4" />
            </button>
            <button
              onClick={() => setTheme("dark")}
              title={t.themeDark}
              style={{ border: "none", cursor: "pointer", borderRadius: 999, padding: "6px 10px", display: "grid", placeItems: "center", background: theme === "dark" ? "var(--app-teal)" : "transparent", color: theme === "dark" ? "var(--app-cta-ink)" : "var(--app-muted)" }}
            >
              <Moon className="h-4 w-4" />
            </button>
          </div>

          <FontSizeButton />

          <div style={{ display: "flex", gap: 2, padding: 3, borderRadius: 999, background: "var(--app-surface-2)", border: "1px solid var(--app-line)" }}>
            {LANG_OPTIONS.map((o) => (
              <button
                key={o.code}
                onClick={() => setLang(o.code)}
                style={{ border: "none", background: lang === o.code ? "var(--app-teal)" : "transparent", color: lang === o.code ? "var(--app-cta-ink)" : "var(--app-muted)", fontFamily: "inherit", fontSize: 11.5, fontWeight: 700, padding: "5px 9px", borderRadius: 999, cursor: "pointer" }}
              >
                {o.label}
              </button>
            ))}
          </div>

          {isAuthed ? (
          <div style={{ position: "relative" }}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              style={{ width: 38, height: 38, borderRadius: "50%", border: "none", cursor: "pointer", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 13, color: "var(--app-cta-ink)", background: "linear-gradient(135deg, var(--app-teal), var(--app-blue))" }}
            >
              {initials}
            </button>
            {menuOpen && (
              <>
                <div onClick={() => setMenuOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 60 }} />
                <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", zIndex: 61, width: 230, background: "var(--app-surface)", border: "1px solid var(--app-line)", borderRadius: 14, padding: 8, boxShadow: "0 18px 50px -12px rgba(0,0,0,.4)" }}>
                  <div style={{ padding: "8px 10px 12px", borderBottom: "1px solid var(--app-line)", marginBottom: 6 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--app-ink)" }} className="truncate">{displayName}</div>
                    <div style={{ fontSize: 12, color: "var(--app-muted)" }}>{user?.role}</div>
                  </div>
                  <button onClick={() => { setMenuOpen(false); setSettingsOpen(true); }} style={menuItem}>
                    <Settings className="h-4 w-4" /> {t.settings}
                  </button>
                  <button onClick={() => { setMenuOpen(false); navigate("/teacher-application"); }} style={menuItem}>
                    <GraduationCap className="h-4 w-4" /> {t.applyTeacher}
                  </button>
                  <button onClick={() => { setMenuOpen(false); handleLogout(); }} style={{ ...menuItem, color: "#dc2626" }}>
                    <LogOut className="h-4 w-4" /> {t.logout}
                  </button>
                </div>
              </>
            )}
          </div>
          ) : (
            <button
              onClick={() => navigate("/login")}
              style={{ display: "flex", alignItems: "center", gap: 6, height: 38, padding: "0 20px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 800, color: "var(--app-cta-ink)", background: "linear-gradient(92deg,var(--app-teal),var(--app-blue))", boxShadow: "var(--app-cta-shadow)", whiteSpace: "nowrap" }}
            >
              → {t.login}
            </button>
          )}
        </div>
      </header>

      {settingsOpen && <SettingsModal user={user} onClose={() => setSettingsOpen(false)} />}
    </>
  );
}

/** Compact Aa text-size control (same behaviour as the dashboard's). */
function FontSizeButton() {
  const t = useTranslation();
  const fontScale = usePrefsStore((s) => s.fontScale);
  const setFontScale = usePrefsStore((s) => s.setFontScale);
  const [open, setOpen] = useState(false);
  const opts = [
    { s: 0.9, label: t.fontSmall },
    { s: 1.0, label: t.fontNormal },
    { s: 1.12, label: t.fontLarge },
    { s: 1.25, label: t.fontXLarge },
  ];
  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setOpen((o) => !o)}
        title={t.fontSize}
        style={{ height: 36, minWidth: 40, padding: "0 10px", borderRadius: 999, cursor: "pointer", background: "var(--app-surface-2)", border: "1px solid var(--app-line)", color: "var(--app-teal-light)", fontFamily: "inherit", display: "grid", placeItems: "center", lineHeight: 1 }}
      >
        <span style={{ fontWeight: 800, letterSpacing: "-.02em" }}>
          <span style={{ fontSize: 15 }}>A</span><span style={{ fontSize: 11 }}>a</span>
        </span>
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 60 }} />
          <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", zIndex: 61, width: 190, background: "var(--app-surface)", border: "1px solid var(--app-line)", borderRadius: 14, padding: 8, boxShadow: "0 18px 50px -12px rgba(0,0,0,.4)" }}>
            <div style={{ fontSize: 11.5, color: "var(--app-muted)", fontWeight: 600, padding: "4px 8px 8px" }}>{t.fontSize}</div>
            {opts.map((o) => {
              const active = Math.abs(fontScale - o.s) < 0.001;
              return (
                <button
                  key={o.s}
                  onClick={() => { setFontScale(o.s); setOpen(false); }}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "9px 10px", borderRadius: 9, border: "none", cursor: "pointer", background: active ? "hsl(var(--primary) / 0.12)" : "transparent", color: active ? "var(--app-teal-light)" : "var(--app-ink)", fontFamily: "inherit", marginBottom: 2 }}
                >
                  <span style={{ fontSize: 12 + (o.s - 0.9) * 12, fontWeight: 600 }}>{o.label}</span>
                  {active && <span style={{ fontSize: 13 }}>✓</span>}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
