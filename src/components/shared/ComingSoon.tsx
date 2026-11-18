import type { ReactNode } from "react";
import { useTranslation } from "@/lib/i18n";

export function ComingSoon({ icon, title, description }: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  const t = useTranslation();
  return (
    <div
      className="flex flex-col items-center justify-center text-center gap-4 px-6"
      style={{ minHeight: "65vh", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" }}
    >
      <div
        className="grid place-items-center"
        style={{
          width: 92, height: 92, borderRadius: 28,
          background: "linear-gradient(135deg, hsl(var(--primary) / 0.14), hsl(var(--primary) / 0.06))",
          border: "1px solid var(--app-line)",
          color: "var(--app-teal-light)",
        }}
      >
        {icon}
      </div>
      <span
        style={{
          fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em",
          color: "var(--app-teal)", background: "hsl(var(--primary) / 0.10)",
          border: "1px solid hsl(var(--primary) / 0.28)", padding: "5px 13px", borderRadius: 999,
        }}
      >
        {t.comingSoon}
      </span>
      <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-.02em" }}>{title}</h1>
      <p className="text-muted-foreground" style={{ fontSize: 14.5, lineHeight: 1.6, maxWidth: 300 }}>
        {description}
      </p>
    </div>
  );
}
