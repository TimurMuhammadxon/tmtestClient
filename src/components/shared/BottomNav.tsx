import { NavLink, useNavigate } from "react-router-dom";
import { Home, BookOpen, BarChart3, School, User, type LucideIcon } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useAuthStore } from "@/store/auth";

export function BottomNav() {
  const t = useTranslation();
  const navigate = useNavigate();
  const isAuthed = !!useAuthStore((s) => s.user);

  // `pub: true` tabs are visible to guests; the rest send guests to login.
  const items: { to: string; icon: LucideIcon; label: string; pub: boolean }[] = [
    { to: "/dashboard", icon: Home, label: t.dashboard, pub: true },
    { to: "/foydali", icon: BookOpen, label: t.useful, pub: true },
    { to: "/progress", icon: BarChart3, label: t.statistics, pub: false },
    { to: "/avtomaktablar", icon: School, label: t.autoschools, pub: false },
    { to: "/profil", icon: User, label: t.profile, pub: false },
  ];

  return (
    <nav
      className="md:hidden flex-none flex"
      style={{
        background: "var(--app-nav-bg)",
        backdropFilter: "blur(14px)",
        borderTop: "1px solid var(--app-line)",
        paddingBottom: "env(safe-area-inset-bottom)",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
      }}
    >
      {items.map(({ to, icon: Icon, label, pub }) => (
        <NavLink
          key={to}
          to={to}
          onClick={(e) => { if (!isAuthed && !pub) { e.preventDefault(); navigate("/login"); } }}
          className="relative flex-1 min-w-0 flex flex-col items-center justify-center"
          style={({ isActive }) => ({
            gap: 4,
            padding: "9px 2px 8px",
            color: isActive ? "var(--app-teal-light)" : "var(--app-dim)",
            textDecoration: "none",
          })}
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span
                  style={{
                    position: "absolute", top: 4, width: 22, height: 3, borderRadius: 3,
                    background: "linear-gradient(90deg,var(--app-teal-light),var(--app-blue))",
                  }}
                />
              )}
              <Icon size={23} strokeWidth={isActive ? 2.2 : 1.9} />
              <span
                style={{
                  fontSize: 10, fontWeight: 600, letterSpacing: "-.01em",
                  maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}
              >
                {label}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
