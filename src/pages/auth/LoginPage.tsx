import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/store/auth";
import { authApi } from "@/api/auth";
import { useTranslation } from "@/lib/i18n";
import { useState } from "react";
import { Eye, EyeOff, LogIn, Phone, KeyRound } from "lucide-react";

const schema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
});

type FormData = z.infer<typeof schema>;
type Mode = "email" | "phone";

const inputStyle = {
  background: "var(--app-surface-2)",
  border: "1px solid var(--app-line)",
  color: "var(--app-ink)",
} as const;
const labelStyle = { color: "var(--app-muted)", fontSize: "13px" } as const;

const primaryBtn = {
  width: "100%",
  padding: "10px 16px",
  border: "none",
  borderRadius: "8px",
  color: "var(--app-cta-ink)",
  fontWeight: 600,
  fontSize: "14px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  fontFamily: "'Outfit', sans-serif",
  background: "linear-gradient(135deg, var(--app-teal), var(--app-blue))",
  boxShadow: "var(--app-cta-shadow)",
} as const;

// Formats raw input into Uzbek national format "XX XXX XX XX" (max 9 digits).
const formatUzNational = (raw: string) => {
  const d = raw.replace(/\D/g, "").slice(0, 9);
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(" ");
};

export function LoginPage() {
  const navigate = useNavigate();
  const setTokens = useAuthStore((s) => s.setTokens);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = useTranslation();

  const [mode, setMode] = useState<Mode>("email");

  // phone flow
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [codeStep, setCodeStep] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setError(null);
    try {
      const res = await authApi.login(data.email, data.password);
      setTokens(res.accessToken, res.refreshToken);
      navigate("/dashboard");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { title?: string } } })?.response?.data?.title;
      setError(msg ?? t.loginOrPasswordWrong);
    }
  };

  const sendCode = async () => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 9) return;
    setPhoneBusy(true);
    setPhoneError(null);
    try {
      await authApi.requestPhoneCode("+998" + digits);
      setCodeStep(true); // backend always 200 (no enumeration)
    } catch {
      setPhoneError(t.error);
    } finally {
      setPhoneBusy(false);
    }
  };

  const verifyCode = async () => {
    if (!code.trim()) return;
    setPhoneBusy(true);
    setPhoneError(null);
    try {
      const res = await authApi.verifyPhoneCode("+998" + phone.replace(/\D/g, ""), code.trim());
      setTokens(res.accessToken, res.refreshToken);
      navigate("/dashboard");
    } catch {
      setPhoneError(t.invalidCode);
    } finally {
      setPhoneBusy(false);
    }
  };

  const phoneDigits = phone.replace(/\D/g, "");

  const tabStyle = (active: boolean) => ({
    flex: 1,
    padding: "9px 0",
    borderRadius: 8,
    border: "none",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 600,
    fontFamily: "inherit",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    background: active ? "var(--app-teal)" : "transparent",
    color: active ? "var(--app-cta-ink)" : "var(--app-muted)",
    transition: "all .15s",
  }) as const;

  return (
    <div className="space-y-6">
      <div>
        <h2 style={{ color: "var(--app-ink)", fontSize: "22px", fontWeight: 700, margin: 0 }}>
          {t.login}
        </h2>
        <p style={{ color: "var(--app-muted)", fontSize: "13px", marginTop: "4px" }}>
          {t.enterAccount}
        </p>
      </div>

      {/* Email / Phone toggle */}
      <div style={{ display: "flex", gap: 4, padding: 4, borderRadius: 10, background: "var(--app-surface-2)", border: "1px solid var(--app-line)" }}>
        <button type="button" style={tabStyle(mode === "email")} onClick={() => setMode("email")}>
          {t.loginEmailTab}
        </button>
        <button type="button" style={tabStyle(mode === "phone")} onClick={() => setMode("phone")}>
          <Phone style={{ width: 14, height: 14 }} /> {t.loginPhoneTab}
        </button>
      </div>

      {mode === "email" && (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" style={labelStyle}>{t.email}</Label>
            <Input id="email" type="email" placeholder="email@example.com" autoComplete="email"
              style={inputStyle} {...register("email")} />
            {errors.email && <p style={{ color: "#dc2626", fontSize: "12px" }}>{t.email}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" style={labelStyle}>{t.password}</Label>
            <div className="relative">
              <Input id="password" type={showPass ? "text" : "password"} placeholder="••••••••"
                autoComplete="current-password" style={{ ...inputStyle, paddingRight: "2.5rem" }}
                {...register("password")} />
              <button type="button" style={{ color: "var(--app-dim)" }}
                className="absolute right-3 top-1/2 -translate-y-1/2 hover:text-slate-300 transition-colors"
                onClick={() => setShowPass((v) => !v)}>
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p style={{ color: "#dc2626", fontSize: "12px" }}>{t.password}</p>}
          </div>

          {error && (
            <div style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: "8px", padding: "10px 12px", color: "#dc2626", fontSize: "13px" }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={isSubmitting}
            style={{ ...primaryBtn, cursor: isSubmitting ? "not-allowed" : "pointer", background: isSubmitting ? "var(--app-surface-2)" : primaryBtn.background, color: isSubmitting ? "var(--app-dim)" : primaryBtn.color, boxShadow: isSubmitting ? "none" : primaryBtn.boxShadow }}>
            {!isSubmitting && <LogIn style={{ width: "16px", height: "16px" }} />}
            {isSubmitting ? t.loadingText : t.login}
          </button>
        </form>
      )}

      {mode === "phone" && (
        <div className="space-y-4">
          {!codeStep ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="phone" style={labelStyle}>{t.phoneNumberLabel}</Label>
                <div style={{ display: "flex", alignItems: "center", gap: 8, height: 40, padding: "0 12px", borderRadius: 8, background: "var(--app-surface-2)", border: "1px solid var(--app-line)" }}>
                  <span style={{ fontSize: 17, lineHeight: 1 }}>🇺🇿</span>
                  <span style={{ color: "var(--app-ink)", fontWeight: 600, fontSize: 14 }}>+998</span>
                  <input id="phone" type="tel" inputMode="numeric" placeholder="90 123 45 67"
                    autoComplete="tel" value={phone}
                    onChange={(e) => setPhone(formatUzNational(e.target.value))}
                    style={{ flex: 1, minWidth: 0, border: "none", outline: "none", background: "transparent", color: "var(--app-ink)", fontSize: 14, fontFamily: "inherit", letterSpacing: "0.03em" }} />
                </div>
                <p style={{ color: "var(--app-dim)", fontSize: "12px" }}>{t.phoneLoginHint}</p>
              </div>
              {phoneError && (
                <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 8, padding: "10px 12px", color: "#dc2626", fontSize: 13 }}>{phoneError}</div>
              )}
              <button type="button" disabled={phoneBusy || phoneDigits.length !== 9} onClick={sendCode}
                style={{ ...primaryBtn, cursor: phoneBusy ? "not-allowed" : "pointer", opacity: phoneDigits.length !== 9 ? 0.6 : 1 }}>
                <Phone style={{ width: 16, height: 16 }} />
                {phoneBusy ? t.loadingText : t.getCodeBtn}
              </button>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <p style={{ color: "var(--app-ink)", fontSize: 14, fontWeight: 600, margin: 0 }}>{t.codeSentTitle}</p>
                <Label htmlFor="code" style={labelStyle}>{t.codeLabel}</Label>
                <Input id="code" type="text" inputMode="numeric" placeholder="——————"
                  autoComplete="one-time-code" style={{ ...inputStyle, letterSpacing: "0.3em", textAlign: "center", fontSize: 18 }}
                  value={code} onChange={(e) => setCode(e.target.value)} />
              </div>
              {phoneError && (
                <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 8, padding: "10px 12px", color: "#dc2626", fontSize: 13 }}>{phoneError}</div>
              )}
              <button type="button" disabled={phoneBusy || !code.trim()} onClick={verifyCode}
                style={{ ...primaryBtn, cursor: phoneBusy ? "not-allowed" : "pointer", opacity: !code.trim() ? 0.6 : 1 }}>
                <KeyRound style={{ width: 16, height: 16 }} />
                {phoneBusy ? t.loadingText : t.verifyCodeBtn}
              </button>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <button type="button" onClick={() => { setCodeStep(false); setCode(""); setPhoneError(null); }}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--app-muted)", fontFamily: "inherit", padding: 0 }}>
                  {t.changeNumber}
                </button>
                <button type="button" disabled={phoneBusy} onClick={sendCode}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--app-teal)", fontFamily: "inherit", fontWeight: 600, padding: 0 }}>
                  {t.resendCode}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, height: "1px", background: "var(--app-line)" }} />
        <span style={{ fontSize: "12px", color: "var(--app-dim)" }}>{t.or}</span>
        <div style={{ flex: 1, height: "1px", background: "var(--app-line)" }} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <GoogleLogin
            theme="filled_black"
            size="large"
            width="100%"
            text="signin_with"
            shape="rectangular"
            onSuccess={async (credentialResponse) => {
              if (!credentialResponse.credential) return;
              setError(null);
              try {
                const res = await authApi.googleLogin(credentialResponse.credential);
                setTokens(res.accessToken, res.refreshToken);
                navigate("/dashboard");
              } catch {
                setError(t.googleError);
              }
            }}
            onError={() => setError(t.googleError)}
          />
        </div>

        <a
          href="https://t.me/pravadrive_bot"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            width: "100%",
            padding: "10px 16px",
            borderRadius: "8px",
            background: "rgba(0,136,204,0.12)",
            border: "1px solid rgba(0,136,204,0.25)",
            color: "#0088cc",
            fontSize: "14px",
            fontWeight: 600,
            textDecoration: "none",
            fontFamily: "'Outfit', sans-serif",
            transition: "all 0.2s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(0,136,204,0.2)";
            e.currentTarget.style.borderColor = "rgba(0,136,204,0.4)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(0,136,204,0.12)";
            e.currentTarget.style.borderColor = "rgba(0,136,204,0.25)";
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L7.19 13.65l-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.958.909z"/>
          </svg>
          {t.telegramLogin}
        </a>
      </div>

      <p style={{ textAlign: "center", fontSize: "13px", color: "var(--app-muted)" }}>
        {t.noAccount}{" "}
        <Link
          to="/register"
          style={{ color: "var(--app-teal)", fontWeight: 600, textDecoration: "none" }}
        >
          {t.register}
        </Link>
      </p>
    </div>
  );
}
