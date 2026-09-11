import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { roadSignsApi, type RoadSignDto } from "@/api/roadSigns";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function RoadSignsPage() {
  const t = useTranslation();
  const navigate = useNavigate();
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [selected, setSelected] = useState<RoadSignDto | null>(null);
  const [selectedCatName, setSelectedCatName] = useState("");

  const { data: categories, isLoading } = useQuery({
    queryKey: ["road-signs"],
    queryFn: roadSignsApi.list,
  });

  if (isLoading) return <PageLoader />;

  const cats = categories ?? [];
  const current = cats.find((c) => c.id === activeCat) ?? cats[0];

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => navigate("/foydali")} className="w-9 h-9 rounded-lg grid place-items-center border bg-card text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold">{t.roadSigns}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{t.selectCategory}</p>
        </div>
      </div>

      {cats.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">{t.comingSoon}</div>
      ) : (
        <>
          {/* Category chips */}
          <div className="flex gap-2 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {cats.map((c) => {
              const on = current?.id === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveCat(c.id)}
                  className={cn(
                    "flex-none px-4 py-2 rounded-full text-sm font-semibold border transition-colors whitespace-nowrap",
                    on ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground hover:bg-accent/40"
                  )}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {/* Signs grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 mt-2">
            {current?.signs.map((s) => (
              <button
                key={s.id}
                onClick={() => { setSelected(s); setSelectedCatName(current.name); }}
                className="rounded-xl border bg-card p-2.5 text-center transition-colors hover:bg-accent/40 shadow-sm dark:shadow-none"
              >
                <div className="aspect-square grid place-items-center overflow-hidden">
                  {s.imageUrl
                    ? <img src={`${s.imageUrl}?v=1`} alt="" loading="lazy" decoding="async" className="w-full h-full object-contain" />
                    : <span className="text-3xl">🚸</span>}
                </div>
                {s.code && <div className="text-[10px] text-muted-foreground font-bold mt-1.5">{s.code}</div>}
                <div className="text-[11px] font-medium leading-tight mt-0.5 line-clamp-2">{s.name}</div>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-5" onClick={() => setSelected(null)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative z-10 w-full max-w-md rounded-2xl border bg-card p-6 text-center shadow-xl max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelected(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-lg grid place-items-center border text-muted-foreground"
            >×</button>
            <div className="mb-4 flex items-center justify-center">
              {selected.imageUrl
                ? <img src={`${selected.imageUrl}?v=1`} alt="" className="object-contain" style={{ maxHeight: 180, maxWidth: "100%" }} />
                : <span className="text-6xl">🚸</span>}
            </div>
            {selected.code && <div className="text-xs font-bold tracking-wide" style={{ color: "hsl(var(--primary))" }}>{selected.code}</div>}
            <h3 className="text-xl font-extrabold mt-1 leading-snug">{selected.name}</h3>
            <span className="inline-block mt-2 text-xs font-medium text-muted-foreground bg-muted px-3 py-1 rounded-full">{selectedCatName}</span>
            {selected.description && (
              <p className="mt-4 text-left text-sm leading-relaxed text-muted-foreground border rounded-xl p-4 bg-background">
                {selected.description}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
