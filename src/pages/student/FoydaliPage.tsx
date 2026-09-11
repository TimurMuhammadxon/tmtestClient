import { useNavigate } from "react-router-dom";
import { ChevronRight, TrafficCone, ParkingSquare, Lightbulb } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export function FoydaliPage() {
  const t = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="mx-auto w-full max-w-2xl">
      <h1 className="text-2xl font-bold mb-1">{t.useful}</h1>
      <p className="text-muted-foreground text-sm mb-5">{t.usefulSub}</p>

      <div className="flex flex-col gap-3">
        <button
          onClick={() => navigate("/foydali/yol-belgilari")}
          className="flex items-center gap-4 rounded-2xl border bg-card p-4 text-left transition-colors hover:bg-accent/40"
        >
          <div className="w-12 h-12 rounded-xl grid place-items-center flex-none"
            style={{ background: "hsl(var(--primary) / 0.12)", color: "hsl(var(--primary))" }}>
            <TrafficCone className="h-6 w-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-lg">{t.roadSigns}</div>
            <div className="text-sm text-muted-foreground">{t.roadSignsSub}</div>
          </div>
          <ChevronRight className="h-5 w-5 flex-none text-muted-foreground" />
        </button>

        <SoonCard icon={<ParkingSquare className="h-6 w-6" />} label={t.autodrome} t={t} />
        <SoonCard icon={<Lightbulb className="h-6 w-6" />} label={t.usefulTips} t={t} />
      </div>
    </div>
  );
}

function SoonCard({ icon, label, t }: { icon: React.ReactNode; label: string; t: ReturnType<typeof useTranslation> }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border bg-card p-4 opacity-90">
      <div className="w-12 h-12 rounded-xl grid place-items-center flex-none bg-muted text-muted-foreground">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-lg">{label}</div>
      </div>
      <span className="text-[11px] font-bold uppercase tracking-wide flex-none px-2.5 py-1 rounded-full"
        style={{ color: "hsl(var(--primary))", background: "hsl(var(--primary) / 0.10)", border: "1px solid hsl(var(--primary) / 0.25)" }}>
        {t.comingSoon}
      </span>
    </div>
  );
}
