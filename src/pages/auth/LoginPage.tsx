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
import { Eye, EyeOff, LogIn } from "lucide-react";

const schema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
});

type FormData = z.infer<typeof schema>;

export function LoginPage() {
  const navigate = useNavigate();
  const setTokens = useAuthStore((s) => s.setTokens);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = useTranslation();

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

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email" style={{ color: "var(--app-muted)", fontSize: "13px" }}>
            {t.email}
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="email@example.com"
            autoComplete="email"
            style={{
              background: "var(--app-surface-2)",
              border: "1px solid var(--app-line)",
              color: "var(--app-ink)",
            }}
            {...register("email")}
          />
          {errors.email && (
            <p style={{ color: "#dc2626", fontSize: "12px" }}>{t.email}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" style={{ color: "var(--app-muted)", fontSize: "13px" }}>
            {t.password}
          </Label>
          <div className="relative">
            <Input
              id="password"
              type={showPass ? "text" : "password"}
              placeholder="••••••••"
              autoComplete="current-password"
              style={{
                background: "var(--app-surface-2)",
                border: "1px solid var(--app-line)",
                color: "var(--app-ink)",
                paddingRight: "2.5rem",
              }}
              {...register("password")}
            />
            <button
              type="button"
              style={{ color: "var(--app-dim)" }}
              className="absolute right-3 top-1/2 -translate-y-1/2 hover:text-slate-300 transition-colors"
              onClick={() => setShowPass((v) => !v)}
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p style={{ color: "#dc2626", fontSize: "12px" }}>{t.password}</p>
          )}
        </div>

        {error && (
          <div style={{
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.2)",
            borderRadius: "8px",
            padding: "10px 12px",
            color: "#dc2626",
            fontSize: "13px",
          }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            width: "100%",
            padding: "10px 16px",
            background: isSubmitting
              ? "var(--app-surface-2)"
              : "linear-gradient(135deg, var(--app-teal), var(--app-blue))",
            border: "none",
            borderRadius: "8px",
            color: isSubmitting ? "var(--app-dim)" : "var(--app-cta-ink)",
            fontWeight: 600,
            fontSize: "14px",
            cursor: isSubmitting ? "not-allowed" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            boxShadow: isSubmitting ? "none" : "var(--app-cta-shadow)",
            transition: "all 0.2s",
            fontFamily: "'Outfit', sans-serif",
          }}
        >
          {!isSubmitting && <LogIn style={{ width: "16px", height: "16px" }} />}
          {isSubmitting ? t.loadingText : t.login}
        </button>
      </form>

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
