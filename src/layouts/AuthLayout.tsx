import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "@/store/auth";
import { GraduationCap } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useLanguageStore, type LangCode } from "@/store/language";

const LANG_OPTIONS: { code: LangCode; label: string }[] = [
  { code: "uz-latn", label: "UZ" },
  { code: "ru",      label: "РУ" },
  { code: "uz-cyrl", label: "ЎЗ" },
];

export function AuthLayout() {
  const { isAuthenticated } = useAuthStore();
  const t = useTranslation();
  const { lang, setLang } = useLanguageStore();

  if (isAuthenticated()) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--app-bg)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        fontFamily: "'Outfit', sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Ambient blobs */}
      <div style={{
        position: "absolute", top: "-15%", left: "-10%",
        width: "500px", height: "500px", borderRadius: "50%",
        background: "radial-gradient(circle, rgba(0, 240, 255, 0.06) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />
      <div style={{
        position: "absolute", bottom: "-20%", right: "-15%",
        width: "600px", height: "600px", borderRadius: "50%",
        background: "radial-gradient(circle, rgba(124, 58, 237, 0.07) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />
      <div style={{
        position: "absolute", top: "40%", right: "20%",
        width: "300px", height: "300px", borderRadius: "50%",
        background: "radial-gradient(circle, rgba(245, 158, 11, 0.04) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />

      {/* Grid overlay */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        backgroundImage: `linear-gradient(rgba(0,240,255,0.02) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,240,255,0.02) 1px, transparent 1px)`,
        backgroundSize: "60px 60px",
      }} />

      <div style={{ width: "100%", maxWidth: "420px", position: "relative", zIndex: 1 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: "64px", height: "64px", borderRadius: "16px",
            background: "linear-gradient(135deg, var(--app-teal), var(--app-blue))",
            boxShadow: "var(--app-cta-shadow)",
            marginBottom: "1rem",
          }}>
            <GraduationCap style={{ width: "32px", height: "32px", color: "var(--app-cta-ink)" }} />
          </div>
          <h1 style={{
            fontSize: "20px", fontWeight: 700, color: "var(--app-ink)",
            letterSpacing: "0.05em", margin: "0",
          }}>
            {t.authTitle}
          </h1>
          <p style={{ color: "var(--app-muted)", fontSize: "13px", marginTop: "4px" }}>
            {t.authSubtitle}
          </p>

          {/* Language switcher */}
          <div style={{ display: "flex", gap: 4, justifyContent: "center", marginTop: "12px" }}>
            {LANG_OPTIONS.map((o) => (
              <button
                key={o.code}
                onClick={() => setLang(o.code)}
                style={{
                  padding: "4px 12px", borderRadius: 6, border: "none", cursor: "pointer",
                  fontSize: 11, fontWeight: 600, fontFamily: "inherit", transition: "all .2s",
                  background: lang === o.code ? "var(--app-teal)" : "var(--app-surface-2)",
                  color: lang === o.code ? "var(--app-cta-ink)" : "var(--app-muted)",
                }}
              >{o.label}</button>
            ))}
          </div>
        </div>

        {/* Card */}
        <div style={{
          background: "var(--app-surface)",
          backdropFilter: "blur(20px)",
          border: "1px solid var(--app-line)",
          borderRadius: "16px",
          padding: "2rem",
          boxShadow: "var(--app-shadow)",
        }}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
