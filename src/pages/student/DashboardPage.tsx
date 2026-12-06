import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { progressApi } from "@/api/progress";
import { attemptsApi } from "@/api/attempts";
import { topicsApi, type TopicStudentDto } from "@/api/topics";
import { biletsApi } from "@/api/bilets";
import { subscriptionsApi } from "@/api/subscriptions";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CreateTestLinkDialog } from "@/components/shared/CreateTestLinkDialog";
import { CompleteProfileModal } from "@/components/shared/CompleteProfileModal";
import { useAuthStore } from "@/store/auth";
import { usePrefsStore } from "@/store/prefs";
import { toast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n";

function AnimatedNumber({ value, suffix = "", duration = 1200 }: {
  value: number; suffix?: string; duration?: number;
}) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let cur = 0;
    const step = value / (duration / 16);
    const t = setInterval(() => {
      cur += step;
      if (cur >= value) { setDisplay(value); clearInterval(t); }
      else setDisplay(Math.floor(cur));
    }, 16);
    return () => clearInterval(t);
  }, [value, duration]);
  return <>{display}{suffix}</>;
}

function Ring({ value, size = 150, stroke = 12, id }: {
  value: number; size?: number; stroke?: number; id: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, value));
  const off = c - (pct / 100) * c;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: "block" }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--app-teal-light)" />
          <stop offset="100%" stopColor="var(--app-blue)" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--app-track)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={off} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.22,.9,.3,1)" }} />
    </svg>
  );
}

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 900px)").matches
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
}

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
        style={{ height: 30, minWidth: 34, padding: "0 8px", borderRadius: 999, cursor: "pointer", background: "var(--app-surface-2)", border: "1px solid var(--app-line)", color: "var(--app-teal-light)", fontFamily: "inherit", display: "grid", placeItems: "center", lineHeight: 1 }}
      >
        <span style={{ fontWeight: 800, letterSpacing: "-.02em" }}>
          <span style={{ fontSize: 14 }}>A</span><span style={{ fontSize: 10 }}>a</span>
        </span>
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 60 }} />
          <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", zIndex: 61, width: 190, background: "var(--app-surface)", border: "1px solid var(--app-line)", borderRadius: 14, padding: 8, boxShadow: "0 18px 50px -12px rgba(0,0,0,.7)" }}>
            <div style={{ fontSize: 11.5, color: "var(--app-muted)", fontWeight: 600, padding: "4px 8px 8px" }}>{t.fontSize}</div>
            {opts.map((o) => {
              const active = Math.abs(fontScale - o.s) < 0.001;
              return (
                <button
                  key={o.s}
                  onClick={() => { setFontScale(o.s); setOpen(false); }}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "9px 10px", borderRadius: 9, border: "none", cursor: "pointer", background: active ? "rgba(34,211,238,.12)" : "transparent", color: active ? "var(--app-teal-light)" : "var(--app-ink)", fontFamily: "inherit", marginBottom: 2 }}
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

const CSS = `
  @keyframes dp-slideUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
  @keyframes dp-fadeIn{from{opacity:0}to{opacity:1}}
  .dp-root *{box-sizing:border-box}
  .dp-root::-webkit-scrollbar{width:6px}
  .dp-root::-webkit-scrollbar-thumb{background:var(--app-line);border-radius:3px}
  .dp-container{padding:16px 16px 40px;max-width:560px;margin:0 auto}
  .dp-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
  .dp-modes{display:flex;flex-direction:column;gap:10px}
  @media(min-width:900px){
    .dp-container{max-width:1040px;padding:26px 26px 48px}
    .dp-stats{gap:14px}
    .dp-modes{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
  }
`;

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const t = useTranslation();
  const isDesktop = useIsDesktop();
  const isTeacher = !!(user && ["Teacher", "Admin", "SuperAdmin", "Owner"].includes(user.role));
  const isAuthed = !!user;

  const needsProfile = !user?.firstName;
  const [profileDismissed, setProfileDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);
  const [subModal, setSubModal] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [newQOpen, setNewQOpen] = useState(false);
  const [hoveredMode, setHoveredMode] = useState<string | null>(null);
  const showCustomMode = usePrefsStore((s) => s.showCustomMode);
  const [linkMode, setLinkMode] = useState<{ flowType: number; title: string } | null>(null);

  useEffect(() => {
    setMounted(true);
    if (!document.getElementById("dp-fonts")) {
      const link = document.createElement("link");
      link.id = "dp-fonts";
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  const { data: dashboard } = useQuery({ queryKey: ["dashboard"], queryFn: progressApi.dashboard, enabled: isAuthed });
  const { data: topics } = useQuery({ queryKey: ["topics-student"], queryFn: topicsApi.list, enabled: isAuthed });
  const { data: bilets } = useQuery({ queryKey: ["bilets"], queryFn: biletsApi.list, enabled: isAuthed });
  const { data: mySubscription } = useQuery({ queryKey: ["my-subscription"], queryFn: subscriptionsApi.getMy, enabled: isAuthed });
  const biletCount = bilets?.length ?? 0;

  const subDaysLeft = mySubscription?.expiresAt
    ? Math.ceil((new Date(mySubscription.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  const startFlow = async (flowType: number, extra?: { topicIds?: string[]; questionCount?: number }) => {
    const k = String(flowType);
    setStarting(k);
    try {
      const { id } = await attemptsApi.start({ flowType, ...extra });
      navigate(`/attempts/${id}`);
    } catch (e: unknown) {
      const status = (e as any)?.response?.status;
      const detail = (e as any)?.response?.data?.detail ?? "";
      if (status === 409 && detail.toLowerCase().includes("subscription")) {
        setSubModal(true);
      } else {
        const msg = (e as any)?.response?.data?.title ?? detail;
        toast({ variant: "destructive", title: msg ?? t.testFailed });
      }
    } finally { setStarting(null); }
  };

  // Guests can see the mode cards but any action sends them to login.
  const openMode = (action: () => void) => {
    if (!isAuthed) { navigate("/login"); return; }
    if (!starting) action();
  };

  const startMistakes = () => {
    if ((dashboard?.errorQuestionsCount ?? 0) === 0) {
      toast({ title: t.mistakesEmpty });
      return;
    }
    startFlow(6);
  };

  const activeTopics = (topics ?? []).filter((tp) => !tp.isDemo);

  const examPrediction = dashboard?.examPassPrediction ?? 0;
  const accuracy = Math.round(dashboard?.accuracyPercent ?? 0);
  const streak = dashboard?.currentStreak ?? 0;
  const totalAnswered = dashboard?.totalAnswered ?? 0;

  const MODES = [
    { id: "topics", icon: "/pravadrive-icon-mavzular.svg", title: t.modeTopics, desc: t.modeTopicsDesc, color: "#38bdf8", badge: t.badgeRecommend, action: () => navigate("/topics"), flowType: 2 },
    { id: "bilets", icon: "/pravadrive-icon-biletlar.svg", title: t.modeBilets, desc: t.modeBiletsDesc, color: "#10b981", badge: `${biletCount} ${t.biletsUnit}`, action: () => navigate("/bilets"), flowType: 1 },
    { id: "exam", icon: "/pravadrive-icon-imtihon.svg", title: t.modeExam, desc: t.examModeDesc, color: "#ef4444", badge: t.badgeOfficial, action: () => startFlow(4), flowType: 4 },
    { id: "marathon", icon: "/pravadrive-icon-marafon.svg", title: t.modeMarathon, desc: t.marathonDesc, color: "#f59e0b", badge: t.badgeUnlimited, action: () => startFlow(5), flowType: 5 },
    { id: "custom", icon: "/pravadrive-icon-ixtiyoriy.svg", title: t.modeCustom, desc: t.customTestDesc, color: "#8b5cf6", badge: t.badgeCustomizable, action: () => setCustomOpen(true), flowType: 3 },
    { id: "newquestions", icon: "/pravadrive-icon-umumiy.svg", title: t.modeNewQuestions, desc: t.modeNewQuestionsDesc, color: "#14b8a6", badge: t.badgeNew, action: () => setNewQOpen(true), flowType: 7 },
  ];

  return (
    <div className="dp-root -m-4 md:-m-6" style={{ minHeight: "100%", background: "var(--app-bg)", color: "var(--app-ink)", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif", position: "relative", overflowX: "hidden" }}>
      <style>{CSS}</style>

      <div style={{ position: "absolute", top: -70, left: "50%", transform: "translateX(-50%)", width: 360, height: 260, borderRadius: "50%", background: "radial-gradient(closest-side,var(--app-glow),transparent 70%)", pointerEvents: "none", zIndex: 0 }} />

      <div className="dp-container" style={{ position: "relative", zIndex: 1 }}>

        {/* Free-trial banner (first 24h) */}
        {mySubscription?.isTrial && (
          <div onClick={() => navigate("/subscription")} style={{ cursor: "pointer", marginBottom: 16, padding: "12px 18px", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "rgba(0,240,255,0.08)", border: "1px solid rgba(0,240,255,0.25)", animation: "dp-fadeIn .4s ease" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 20 }}>🎁</span>
              <span style={{ fontSize: 14, color: "var(--app-teal)", fontWeight: 500 }}>
                {t.trialActive} · {(() => {
                  const msLeft = Math.max(0, new Date(mySubscription.expiresAt).getTime() - Date.now());
                  return msLeft >= 86400000
                    ? t.trialDaysLeft.replace("{days}", String(Math.ceil(msLeft / 86400000)))
                    : t.trialHoursLeft.replace("{hours}", String(Math.ceil(msLeft / 3600000)));
                })()}
              </span>
            </div>
            <span style={{ fontSize: 13, color: "var(--app-muted)", whiteSpace: "nowrap" }}>{t.subscription} →</span>
          </div>
        )}

        {/* Subscription expiry banner */}
        {!mySubscription?.isTrial && subDaysLeft !== null && subDaysLeft <= 3 && (
          <div onClick={() => navigate("/subscription")} style={{ cursor: "pointer", marginBottom: 16, padding: "12px 18px", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: subDaysLeft <= 0 ? "rgba(239,68,68,0.12)" : "rgba(245,158,11,0.10)", border: `1px solid ${subDaysLeft <= 0 ? "rgba(239,68,68,0.3)" : "rgba(245,158,11,0.3)"}`, animation: "dp-fadeIn .4s ease" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 20 }}>{subDaysLeft <= 0 ? "🔴" : "⚠️"}</span>
              <span style={{ fontSize: 14, color: subDaysLeft <= 0 ? "#f87171" : "#fbbf24", fontWeight: 500 }}>
                {subDaysLeft <= 0 ? t.subExpired : subDaysLeft === 1 ? t.subExpirestoday : t.subExpiresSoon.replace("{days}", String(subDaysLeft))}
              </span>
            </div>
            <span style={{ fontSize: 13, color: "var(--app-muted)", whiteSpace: "nowrap" }}>{t.pay} →</span>
          </div>
        )}

        {/* Hello + streak + Obuna (hidden for guests) */}
        {isAuthed && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "nowrap", margin: "6px 0 16px", animation: mounted ? "dp-fadeIn .5s ease" : "none" }}>
          <h1 style={{ margin: 0, fontSize: isDesktop ? 24 : 20, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.2, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {t.hello}, {user?.firstName ?? user?.email?.split("@")[0]}
          </h1>
          <div style={{ marginLeft: "auto", display: "flex", gap: 7, alignItems: "center", flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--app-amber)", background: "var(--app-amber-bg)", border: "1px solid var(--app-amber-line)", padding: "5px 10px", borderRadius: 999, fontSize: 12.5, fontWeight: 700, whiteSpace: "nowrap" }}>
              🔥 {streak} {t.days}
            </div>
            <button onClick={() => navigate("/subscription")} style={{ display: "flex", alignItems: "center", gap: 5, height: 30, padding: "0 10px", borderRadius: 999, cursor: "pointer", background: "var(--app-surface-2)", border: "1px solid var(--app-line)", color: "var(--app-teal-light)", fontSize: 13, fontWeight: 600, fontFamily: "inherit", whiteSpace: "nowrap" }}>
              <img src="/pravadrive-icon-obuna.svg" alt="" style={{ width: 14, height: 14 }} />
              {t.subscription}
            </button>
            {!isDesktop && <FontSizeButton />}
          </div>
        </div>
        )}

        {/* Guest CTA — prompts login */}
        {!isAuthed && (
          <div onClick={() => navigate("/login")} style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 14, padding: "16px 18px", borderRadius: 16, margin: "6px 0 16px", background: "var(--app-glow)", border: "1px solid var(--app-line)", animation: mounted ? "dp-fadeIn .5s ease" : "none" }}>
            <span style={{ fontSize: 26 }}>🔐</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--app-ink)" }}>{t.guestCtaTitle}</div>
              <div style={{ fontSize: 13, color: "var(--app-muted)" }}>{t.guestCtaSub}</div>
            </div>
            <span style={{ flex: "none", display: "flex", alignItems: "center", gap: 6, height: 38, padding: "0 18px", borderRadius: 999, background: "linear-gradient(92deg,var(--app-teal),var(--app-blue))", color: "var(--app-cta-ink)", fontSize: 14, fontWeight: 800, whiteSpace: "nowrap" }}>→ {t.login}</span>
          </div>
        )}

        {isDesktop ? (
        <>
        {/* ===================== DESKTOP ===================== */}
        {/* Personal blocks (hero + stats) — hidden for guests */}
        {isAuthed && (<>
        {/* Hero — readiness (compact: label + % inline, thin bar, full-width CTA) */}
        <section style={{ background: "var(--app-hero-grad)", border: "1px solid var(--app-line)", borderRadius: 20, padding: "16px 22px", animation: mounted ? "dp-slideUp .5s ease both" : "none" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontSize: 16, color: "var(--app-muted)", fontWeight: 600 }}>{t.examReadiness}</span>
            <span style={{ marginLeft: "auto", fontSize: 34, fontWeight: 800, letterSpacing: "-.04em", fontFamily: "'JetBrains Mono', monospace", background: "linear-gradient(92deg,var(--app-teal-light),var(--app-blue))", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", lineHeight: 1 }}>
              <AnimatedNumber value={examPrediction} suffix="%" />
            </span>
          </div>
          <div style={{ margin: "12px 0", height: 12, borderRadius: 8, background: "var(--app-track)", border: "1px solid var(--app-line)", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", inset: 0, width: `${examPrediction}%`, borderRadius: 7, background: "linear-gradient(90deg,var(--app-teal-light),var(--app-teal) 45%,var(--app-blue))", transition: "width 1.1s cubic-bezier(.22,.9,.3,1)" }}>
              <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(90deg,var(--app-track-dash) 0 10px,transparent 10px 26px)", opacity: .55 }} />
            </div>
          </div>
          <button disabled={!!starting} onClick={() => startFlow(4)} style={{ marginTop: 14, width: "100%", minHeight: 50, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, border: 0, borderRadius: 14, cursor: starting ? "wait" : "pointer", background: "linear-gradient(92deg,var(--app-teal),var(--app-blue))", color: "var(--app-cta-ink)", fontSize: 17, fontWeight: 800, letterSpacing: "-.01em", fontFamily: "inherit", boxShadow: "var(--app-cta-shadow)", opacity: starting === "4" ? 0.7 : 1 }}>
            ⚡ {starting === "4" ? t.loading : t.startExam}
          </button>
        </section>

        {/* Stats row (4 cards) */}
        {(() => {
          const total = dashboard?.totalQuestions ?? 0;
          const mastered = dashboard?.masteredQuestions ?? 0;
          const mPct = total > 0 ? Math.round((mastered / total) * 100) : 0;
          const cardBase = { background: "var(--app-surface)", border: "1px solid var(--app-line)", borderRadius: 16 } as const;
          return (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.35fr", gap: 14, marginTop: 16, animation: mounted ? "dp-slideUp .5s ease .05s both" : "none" }}>
              <div style={{ ...cardBase, padding: "18px 18px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-.03em", color: "var(--app-ink)", fontFamily: "'JetBrains Mono', monospace", lineHeight: 1 }}>
                  <AnimatedNumber value={totalAnswered} />
                </div>
                <div style={{ marginTop: 6, fontSize: 14.5, color: "var(--app-muted)", fontWeight: 500 }}>{t.statSolved}</div>
              </div>
              <div style={{ ...cardBase, padding: "18px 18px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-.03em", color: "var(--app-green)", fontFamily: "'JetBrains Mono', monospace", lineHeight: 1 }}>
                  <AnimatedNumber value={accuracy} suffix="%" />
                </div>
                <div style={{ marginTop: 6, fontSize: 14.5, color: "var(--app-muted)", fontWeight: 500 }}>{t.statCorrect}</div>
              </div>
              <div style={{ ...cardBase, padding: "16px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, color: "var(--app-muted)", fontWeight: 500 }}>{t.masteryTitle}</div>
                  <div style={{ marginTop: 6, fontSize: 27, fontWeight: 800, color: "var(--app-teal)", fontFamily: "'JetBrains Mono', monospace", letterSpacing: "-.02em", lineHeight: 1 }}>
                    {mastered}<span style={{ color: "var(--app-dim)", fontSize: 15 }}> / {total}</span>
                  </div>
                </div>
                <div style={{ position: "relative", flex: "none", width: 58, height: 58, display: "grid", placeItems: "center" }}>
                  <Ring value={mPct} size={58} stroke={6} id="dp-mastery-ring" />
                  <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 13, fontWeight: 700, color: "var(--app-teal-light)", fontFamily: "'JetBrains Mono', monospace" }}>{mPct}%</div>
                </div>
              </div>
            </div>
          );
        })()}
        </>)}

        {/* Modes grid (Mavzular/Biletlar featured) */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 22, animation: mounted ? "dp-slideUp .5s ease .1s both" : "none" }}>
          {MODES.filter((m) => m.id !== "exam").map((mode) => {
            const hovered = hoveredMode === mode.id;
            const canLink = isTeacher && mode.id !== "topics" && mode.id !== "bilets";
            return (
              <div key={mode.id} onMouseEnter={() => setHoveredMode(mode.id)} onMouseLeave={() => setHoveredMode(null)} onClick={() => openMode(mode.action)}
                style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 72, padding: "12px 16px", borderRadius: 16, cursor: starting ? "wait" : "pointer", background: hovered ? "var(--app-surface-2)" : "var(--app-surface)", border: `1px solid ${hovered ? mode.color + "40" : "var(--app-line)"}`, transition: "all .25s ease" }}>
                <div style={{ width: 46, height: 46, flex: "none", borderRadius: 13, display: "grid", placeItems: "center", background: `linear-gradient(135deg,${mode.color}22,${mode.color}10)`, border: `1px solid ${mode.color}30` }}>
                  <img src={mode.icon} alt="" style={{ width: 26, height: 26 }} />
                </div>
                <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 20, fontWeight: 700, color: "var(--app-ink)", letterSpacing: "-.01em" }}>{mode.title}</span>
                </div>
                {canLink && (
                  <button onClick={(e) => { e.stopPropagation(); setLinkMode({ flowType: mode.flowType, title: mode.title }); }} style={{ width: 30, height: 30, flex: "none", borderRadius: 8, border: "1px solid var(--app-line)", background: "var(--app-surface-2)", cursor: "pointer", color: "var(--app-muted)", display: "grid", placeItems: "center", fontSize: 13 }} title={t.createLink}>🔗</button>
                )}
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--app-dim)" strokeWidth={2} strokeLinecap="round" style={{ flex: "none" }}><path d="m9 6 6 6-6 6" /></svg>
              </div>
            );
          })}
          {/* Xatolar ustida ishlash — hidden for guests */}
          {isAuthed && (
          <div onClick={startMistakes} style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 72, padding: "12px 16px", borderRadius: 16, cursor: "pointer", background: "var(--app-amber-bg)", border: "1px solid var(--app-amber-line)" }}>
            <div style={{ width: 46, height: 46, flex: "none", borderRadius: 13, display: "grid", placeItems: "center", background: "var(--app-amber-bg)", color: "var(--app-amber)" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 4.3 2.6 17.5A1.6 1.6 0 0 0 4 20h16a1.6 1.6 0 0 0 1.4-2.5L13.7 4.3a2 2 0 0 0-3.4 0z" /><path d="M12 9.5v4M12 16.6h.01" /></svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: "var(--app-ink)", letterSpacing: "-.01em" }}>{t.mistakesTitle}</div>
              <div style={{ marginTop: 2, fontSize: 12.5, color: "var(--app-amber-text)", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {(dashboard?.errorQuestionsCount ?? 0) > 0 ? t.mistakesSub.replace("{count}", String(dashboard?.errorQuestionsCount ?? 0)) : t.mistakesEmpty}
              </div>
            </div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8a7a55" strokeWidth={2} strokeLinecap="round" style={{ flex: "none" }}><path d="m9 6 6 6-6 6" /></svg>
          </div>
          )}
        </div>

        {/* Foydali — desktop only (mobile reaches it via the bottom nav tab) */}
        <h2 style={{ margin: "26px 0 14px", fontSize: 19, fontWeight: 700, letterSpacing: "-.01em", color: "var(--app-ink)" }}>{t.useful}</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <div onClick={() => navigate("/foydali/yol-belgilari")} style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 72, padding: "12px 16px", borderRadius: 16, cursor: "pointer", background: "var(--app-surface)", border: "1px solid var(--app-line)", boxShadow: "var(--app-shadow-sm)" }}>
            <div style={{ width: 46, height: 46, flex: "none", borderRadius: 13, display: "grid", placeItems: "center", fontSize: 24, background: "hsl(var(--primary) / 0.12)" }}>🚸</div>
            <div style={{ flex: 1, minWidth: 0, fontSize: 18, fontWeight: 700, color: "var(--app-ink)" }}>{t.roadSigns}</div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--app-dim)" strokeWidth={2} strokeLinecap="round" style={{ flex: "none" }}><path d="m9 6 6 6-6 6" /></svg>
          </div>
          {([[t.autodrome, "🅿️"], [t.usefulTips, "💡"]] as const).map(([label, icon]) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 72, padding: "12px 16px", borderRadius: 16, background: "var(--app-surface)", border: "1px solid var(--app-line)", boxShadow: "var(--app-shadow-sm)" }}>
              <div style={{ width: 46, height: 46, flex: "none", borderRadius: 13, display: "grid", placeItems: "center", fontSize: 24, background: "var(--app-surface-2)" }}>{icon}</div>
              <div style={{ flex: 1, minWidth: 0, fontSize: 18, fontWeight: 700, color: "var(--app-ink)" }}>{label}</div>
              <span style={{ flex: "none", fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", padding: "3px 9px", borderRadius: 100, background: "hsl(var(--primary) / 0.10)", color: "hsl(var(--primary))", border: "1px solid hsl(var(--primary) / 0.25)" }}>{t.comingSoon}</span>
            </div>
          ))}
        </div>
        </>
        ) : (
        <>
        {/* ===================== MOBILE ===================== */}
        {/* Hero — readiness (hidden for guests) */}
        {isAuthed && (
        <section style={{ background: "var(--app-hero-grad)", border: "1px solid var(--app-line)", borderRadius: 20, padding: "20px 20px 18px", position: "relative", overflow: "hidden", animation: mounted ? "dp-slideUp .5s ease both" : "none" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontSize: 16, color: "var(--app-muted)", fontWeight: 600 }}>{t.examReadiness}</span>
            <span style={{ marginLeft: "auto", fontSize: 40, fontWeight: 800, letterSpacing: "-.04em", fontFamily: "'JetBrains Mono', monospace", background: "linear-gradient(92deg,var(--app-teal-light),var(--app-blue))", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", lineHeight: 1 }}>
              <AnimatedNumber value={examPrediction} suffix="%" />
            </span>
          </div>
          <div style={{ margin: "14px 0", height: 14, borderRadius: 8, background: "var(--app-track)", border: "1px solid var(--app-line)", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", inset: 0, width: `${examPrediction}%`, borderRadius: 7, background: "linear-gradient(90deg,var(--app-teal-light),var(--app-teal) 45%,var(--app-blue))", transition: "width 1.1s cubic-bezier(.22,.9,.3,1)" }}>
              <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(90deg,var(--app-track-dash) 0 10px,transparent 10px 26px)", opacity: .55 }} />
            </div>
          </div>
          <button disabled={!!starting} onClick={() => startFlow(4)} style={{ marginTop: 16, width: "100%", minHeight: 54, display: "flex", alignItems: "center", justifyContent: "center", gap: 9, border: 0, borderRadius: 14, cursor: starting ? "wait" : "pointer", background: "linear-gradient(92deg,var(--app-teal),var(--app-blue))", color: "var(--app-cta-ink)", fontSize: 17.5, fontWeight: 800, letterSpacing: "-.01em", fontFamily: "inherit", boxShadow: "var(--app-cta-shadow)", opacity: starting === "4" ? 0.7 : 1 }}>
            ⚡ {starting === "4" ? t.loading : t.startExam}
          </button>
        </section>
        )}

        {/* Mashq rejimlari */}
        <div className="dp-modes" style={{ marginTop: 16, animation: mounted ? "dp-slideUp .5s ease .1s both" : "none" }}>
          {MODES.filter((m) => m.id !== "exam" && (m.id !== "custom" || showCustomMode)).map((mode) => {
            const hovered = hoveredMode === mode.id;
            const canLink = isTeacher && mode.id !== "topics" && mode.id !== "bilets";
            return (
              <div
                key={mode.id}
                onMouseEnter={() => setHoveredMode(mode.id)}
                onMouseLeave={() => setHoveredMode(null)}
                onClick={() => openMode(mode.action)}
                style={{
                  display: "flex", alignItems: "center", gap: 14, minHeight: 70,
                  padding: "12px 14px", borderRadius: 16, cursor: starting ? "wait" : "pointer",
                  background: hovered ? "var(--app-surface-2)" : "var(--app-surface)",
                  border: `1px solid ${hovered ? mode.color + "40" : "var(--app-line)"}`,
                  transition: "all .25s ease",
                }}
              >
                <div style={{ width: 46, height: 46, flex: "none", borderRadius: 13, display: "grid", placeItems: "center", background: `linear-gradient(135deg,${mode.color}22,${mode.color}10)`, border: `1px solid ${mode.color}30` }}>
                  <img src={mode.icon} alt="" style={{ width: 26, height: 26 }} />
                </div>
                <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 20, fontWeight: 700, color: "var(--app-ink)", letterSpacing: "-.01em" }}>{mode.title}</span>
                </div>
                {canLink && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setLinkMode({ flowType: mode.flowType, title: mode.title }); }}
                    style={{ width: 30, height: 30, flex: "none", borderRadius: 8, border: "1px solid var(--app-line)", background: "var(--app-surface-2)", cursor: "pointer", color: "var(--app-muted)", display: "grid", placeItems: "center", fontSize: 13 }}
                    title={t.createLink}
                  >🔗</button>
                )}
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--app-dim)" strokeWidth={2} strokeLinecap="round" style={{ flex: "none" }}><path d="m9 6 6 6-6 6" /></svg>
              </div>
            );
          })}
        </div>

        {/* Xatolar ustida ishlash (hidden for guests) */}
        {isAuthed && (() => {
          const cnt = dashboard?.errorQuestionsCount ?? 0;
          return (
            <div onClick={startMistakes} style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 14, padding: 14, borderRadius: 16, cursor: "pointer", background: "var(--app-amber-bg)", border: "1px solid var(--app-amber-line)", animation: mounted ? "dp-slideUp .5s ease .12s both" : "none" }}>
              <div style={{ width: 42, height: 42, flex: "none", borderRadius: 12, display: "grid", placeItems: "center", background: "var(--app-amber-bg)", color: "var(--app-amber)" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 4.3 2.6 17.5A1.6 1.6 0 0 0 4 20h16a1.6 1.6 0 0 0 1.4-2.5L13.7 4.3a2 2 0 0 0-3.4 0z" /><path d="M12 9.5v4M12 16.6h.01" /></svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 17, fontWeight: 700, color: "var(--app-ink)" }}>{t.mistakesTitle}</div>
                <div style={{ marginTop: 3, fontSize: 14, color: "var(--app-amber-text)", fontWeight: 500 }}>
                  {cnt > 0 ? t.mistakesSub.replace("{count}", String(cnt)) : t.mistakesEmpty}
                </div>
              </div>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8a7a55" strokeWidth={2} strokeLinecap="round" style={{ flex: "none" }}><path d="m9 6 6 6-6 6" /></svg>
            </div>
          );
        })()}
        </>
        )}

      </div>

      {/* Complete profile modal */}
      {isAuthed && needsProfile && !profileDismissed && (
        <CompleteProfileModal onClose={() => setProfileDismissed(true)} />
      )}

      {/* Teacher link dialog */}
      {linkMode && (
        <CreateTestLinkDialog open onClose={() => setLinkMode(null)} defaultTitle={linkMode.title} flowType={linkMode.flowType} />
      )}

      {/* Custom test dialog */}
      <CustomTestDialog
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        topics={activeTopics}
        onStart={(topicIds, count) => { setCustomOpen(false); startFlow(3, { topicIds, questionCount: count }); }}
        isStarting={starting === "3"}
      />

      {/* New questions dialog */}
      <NewQuestionsDialog
        open={newQOpen}
        onClose={() => setNewQOpen(false)}
        onStart={(count) => { setNewQOpen(false); startFlow(7, { questionCount: count }); }}
        isStarting={starting === "7"}
      />

      {/* Subscription modal */}
      {subModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} onClick={() => setSubModal(false)}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.7)", backdropFilter: "blur(8px)" }} />
          <div style={{ position: "relative", zIndex: 1, background: "var(--app-surface)", border: "1px solid var(--app-line)", borderRadius: 24, padding: 40, maxWidth: 380, width: "100%", boxShadow: "0 24px 80px rgba(0,0,0,.6)", textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setSubModal(false)} style={{ position: "absolute", top: 16, right: 16, width: 28, height: 28, borderRadius: 8, border: "1px solid var(--app-line)", background: "var(--app-surface-2)", cursor: "pointer", color: "var(--app-muted)", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
            <img src="/pravadrive-icon-obuna.svg" alt="" style={{ width: 56, height: 56, margin: "0 auto 16px" }} />
            <h3 style={{ fontSize: 20, fontWeight: 700, color: "var(--app-ink)", marginBottom: 8 }}>{t.subscriptionRequired}</h3>
            <p style={{ fontSize: 14, color: "var(--app-muted)", marginBottom: 28, lineHeight: 1.6 }}>{t.subscriptionRequiredDesc}</p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <button onClick={() => setSubModal(false)} style={{ padding: "10px 20px", borderRadius: 10, background: "var(--app-surface-2)", border: "1px solid var(--app-line)", color: "var(--app-muted)", cursor: "pointer", fontSize: 14, fontFamily: "inherit" }}>{t.close}</button>
              <button onClick={() => { setSubModal(false); navigate("/subscription"); }} style={{ padding: "10px 20px", borderRadius: 10, background: "linear-gradient(135deg,var(--app-teal),#6366f1)", border: "none", color: "var(--app-cta-ink)", cursor: "pointer", fontSize: 14, fontWeight: 700, fontFamily: "inherit" }}>{t.getSubscription} →</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CustomTestDialog({ open, onClose, topics, onStart, isStarting }: {
  open: boolean; onClose: () => void; topics: TopicStudentDto[]; onStart: (topicIds: string[], count: number) => void; isStarting: boolean;
}) {
  const t = useTranslation();
  const [selected, setSelected] = useState<string[]>([]);
  const [count, setCount] = useState(20);
  const toggleAll = () => setSelected(selected.length === topics.length ? [] : topics.map((tp) => tp.id));
  const toggle = (id: string) => setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  const effectiveTopics = selected.length === 0 ? topics.map((tp) => tp.id) : selected;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader><DialogTitle>{t.customTestSettings}</DialogTitle></DialogHeader>
        <div className="flex-1 overflow-y-auto space-y-5 py-2 pr-1">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">{t.topics}</p>
              <button className="text-xs text-primary hover:underline" onClick={toggleAll}>{selected.length === topics.length ? t.deselectAll : t.selectAll}</button>
            </div>
            <p className="text-xs text-muted-foreground">{selected.length === 0 ? t.noneSelected : `${selected.length} ${t.selectedCount}`}</p>
            <div className="border rounded-lg divide-y max-h-52 overflow-y-auto">
              {topics.map((tp) => (
                <label key={tp.id} className="flex items-center gap-3 px-3 py-2 hover:bg-accent cursor-pointer">
                  <Checkbox checked={selected.includes(tp.id)} onCheckedChange={() => toggle(tp.id)} />
                  <span className="text-sm">{tp.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">{t.questionCount}</p>
              <span className="text-2xl font-bold text-primary">{count}</span>
            </div>
            <Slider min={5} max={100} step={5} value={[count]} onValueChange={([v]) => setCount(v)} />
            <div className="flex justify-between text-xs text-muted-foreground"><span>5</span><span>100</span></div>
          </div>
        </div>
        <DialogFooter className="pt-2">
          <Button variant="outline" onClick={onClose}>{t.cancel}</Button>
          <Button onClick={() => onStart(effectiveTopics, count)} disabled={isStarting}>{isStarting ? t.loading : t.start}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NewQuestionsDialog({ open, onClose, onStart, isStarting }: {
  open: boolean; onClose: () => void; onStart: (count: number) => void; isStarting: boolean;
}) {
  const t = useTranslation();
  const options = [20, 40, 50, 100];
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>{t.modeNewQuestions}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground -mt-1">{t.newQuestionsPick}</p>
        <div className="grid grid-cols-2 gap-3 py-2">
          {options.map((n) => (
            <button
              key={n}
              disabled={isStarting}
              onClick={() => onStart(n)}
              className="rounded-xl border-2 border-border py-5 text-center font-bold text-2xl transition-colors hover:border-primary hover:bg-primary/5 disabled:opacity-50"
            >
              {n}
              <span className="block text-xs font-medium text-muted-foreground mt-1">{t.newQuestionsUnit}</span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
