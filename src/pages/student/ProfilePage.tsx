import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Crown, Settings as SettingsIcon, LogOut, ChevronRight } from "lucide-react";
import { useAuthStore } from "@/store/auth";
import { authApi } from "@/api/auth";
import { useLanguageStore, type LangCode } from "@/store/language";
import { useTranslation } from "@/lib/i18n";
import { SettingsModal, useNavItems } from "@/components/shared/Sidebar";

const LANG_OPTIONS: { code: LangCode; label: string }[] = [
  { code: "uz-latn", label: "UZ" },
  { code: "ru", label: "РУ" },
  { code: "uz-cyrl", label: "ЎЗ" },
];

export function ProfilePage() {
  const t = useTranslation();
  const navigate = useNavigate();
  const { user, clearAuth, refreshToken } = useAuthStore();
  const { lang, setLang } = useLanguageStore();
  const { teacherItems, adminItems } = useNavItems();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const isTeacher = !!(user && ["Teacher", "Admin", "SuperAdmin", "Owner"].includes(user.role));
  const isAdmin = !!(user && ["Admin", "SuperAdmin", "Owner"].includes(user.role));

  const displayName = user?.firstName
    ? `${user.firstName}${user.lastName ? " " + user.lastName : ""}`
    : user?.email?.split("@")[0] ?? "";
  const initials = user?.firstName
    ? user.firstName.slice(0, 1).toUpperCase() + (user.lastName?.slice(0, 1).toUpperCase() ?? "")
    : user?.email?.slice(0, 2).toUpperCase() ?? "U";

  const handleLogout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } finally {
      clearAuth();
      navigate("/login");
    }
  };

  const rowClass =
    "flex items-center gap-3 w-full text-left rounded-xl border bg-card px-4 py-3.5 transition-colors hover:bg-accent/40";

  return (
    <div className="mx-auto w-full" style={{ maxWidth: 560 }}>
      {/* User card */}
      <div className="flex items-center gap-3 rounded-2xl border bg-card p-4 mb-5">
        <div
          className="grid place-items-center rounded-xl flex-none"
          style={{
            width: 52, height: 52, fontSize: 17, fontWeight: 700, color: "#22D3EE",
            background: "linear-gradient(135deg, rgba(34,211,238,.16), rgba(124,58,237,.14))",
            border: "1px solid rgba(34,211,238,.22)",
          }}
        >
          {initials}
        </div>
        <div className="min-w-0">
          <p className="font-semibold truncate" style={{ fontSize: 17 }}>{displayName}</p>
          <p className="text-muted-foreground truncate" style={{ fontSize: 13 }}>{user?.email}</p>
        </div>
      </div>

      {/* Language */}
      <p className="text-muted-foreground mb-2 px-1" style={{ fontSize: 12, fontWeight: 600 }}>{t.language}</p>
      <div
        className="flex gap-1.5 mb-5 p-1 rounded-xl border bg-card"
      >
        {LANG_OPTIONS.map((o) => (
          <button
            key={o.code}
            onClick={() => setLang(o.code)}
            className="flex-1 rounded-lg transition-colors"
            style={{
              padding: "9px 0", border: "none", cursor: "pointer",
              fontSize: 13.5, fontWeight: 600,
              background: lang === o.code ? "rgba(34,211,238,0.14)" : "transparent",
              color: lang === o.code ? "#22D3EE" : "hsl(var(--muted-foreground))",
            }}
          >
            {o.label}
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2.5">
        <button className={rowClass} onClick={() => navigate("/subscription")}>
          <Crown className="h-5 w-5 flex-none" style={{ color: "#F5B451" }} />
          <span className="flex-1" style={{ fontSize: 15, fontWeight: 500 }}>{t.subscription}</span>
          <ChevronRight className="h-4 w-4 flex-none text-muted-foreground" />
        </button>

        <button className={rowClass} onClick={() => setSettingsOpen(true)}>
          <SettingsIcon className="h-5 w-5 flex-none text-muted-foreground" />
          <span className="flex-1" style={{ fontSize: 15, fontWeight: 500 }}>{t.settings}</span>
          <ChevronRight className="h-4 w-4 flex-none text-muted-foreground" />
        </button>
      </div>

      {/* Teacher / Admin sections */}
      {isTeacher && (
        <>
          <p className="text-muted-foreground mt-6 mb-2 px-1 uppercase" style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".08em" }}>{t.teacher}</p>
          <div className="flex flex-col gap-2.5">
            {teacherItems.map((item) => (
              <NavRow key={item.to} to={item.to} icon={item.icon} label={item.label} rowClass={rowClass} />
            ))}
          </div>
        </>
      )}
      {isAdmin && (
        <>
          <p className="text-muted-foreground mt-6 mb-2 px-1 uppercase" style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".08em" }}>Admin</p>
          <div className="flex flex-col gap-2.5">
            {adminItems
              .filter((item) => !item.roles || item.roles.includes(user?.role ?? ""))
              .map((item) => (
                <NavRow key={item.to} to={item.to} icon={item.icon} label={item.label} rowClass={rowClass} />
              ))}
          </div>
        </>
      )}

      {/* Logout */}
      <button className={rowClass + " mt-6"} onClick={handleLogout}>
        <LogOut className="h-5 w-5 flex-none" style={{ color: "#f87171" }} />
        <span className="flex-1" style={{ fontSize: 15, fontWeight: 500, color: "#f87171" }}>{t.logout}</span>
      </button>

      {settingsOpen && <SettingsModal user={user} onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

function NavRow({ to, icon, label, rowClass }: {
  to: string; icon: React.ElementType | string; label: string; rowClass: string;
}) {
  const isImg = typeof icon === "string";
  const Icon = icon;
  return (
    <NavLink to={to} className={rowClass}>
      {isImg ? (
        <img src={icon as string} alt="" className="h-5 w-5 flex-none" style={{ opacity: 0.7 }} />
      ) : (
        <Icon className="h-5 w-5 flex-none text-muted-foreground" />
      )}
      <span className="flex-1" style={{ fontSize: 15, fontWeight: 500 }}>{label}</span>
      <ChevronRight className="h-4 w-4 flex-none text-muted-foreground" />
    </NavLink>
  );
}
