import { useQuery } from "@tanstack/react-query";
import { progressApi } from "@/api/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { useTranslation, getFlowLabel } from "@/lib/i18n";
import { format } from "date-fns";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, CheckCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ErrorQuestionDetailDto, DailyActivityDto } from "@/types";

const DAY_LABELS_KEY = ["daySun", "dayMon", "dayTue", "dayWed", "dayThu", "dayFri", "daySat"] as const;

// Server already returns the accurate 7-day series (UTC+5); just map to the chart shape.
function mapWeekly(weekly: DailyActivityDto[] | undefined, dayLabels: string[]) {
  return (weekly ?? []).map((d) => ({
    day: dayLabels[new Date(`${d.date}T00:00:00`).getDay()],
    tests: d.answersCount,
    correct: Math.round(d.accuracyPercent),
  }));
}

function MiniBar({ value, color }: { value: number; color: string }) {
  return (
    <div style={{ width: "100%", height: 6, borderRadius: 3, background: "var(--app-track)", overflow: "hidden" }}>
      <div style={{ width: `${Math.min(value, 100)}%`, height: "100%", borderRadius: 3, background: `linear-gradient(90deg, ${color}, ${color}cc)`, boxShadow: `0 0 12px ${color}60`, transition: "width 1.2s cubic-bezier(0.4,0,0.2,1)" }} />
    </div>
  );
}

function useGradeBadge() {
  const t = useTranslation();
  return (grade: string) => {
    switch (grade) {
      case "A'lo": return <Badge variant="success">{t.excellent}</Badge>;
      case "Yaxshi": return <Badge className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-800/50">{t.good}</Badge>;
      case "Naqsh": return <Badge variant="warning">{t.needRepeat}</Badge>;
      case "Kritik": return <Badge variant="destructive">{t.critical}</Badge>;
      default: return <Badge variant="outline">{grade}</Badge>;
    }
  };
}

function useStatusBadge() {
  const t = useTranslation();
  return (status: string) => {
    switch (status) {
      case "Passed": return <Badge variant="success">{t.statusPassed}</Badge>;
      case "Failed": return <Badge variant="destructive">{t.statusFailed}</Badge>;
      case "Completed": return <Badge variant="secondary">{t.statusCompleted}</Badge>;
      default: return <Badge variant="outline">{t.inProgress}</Badge>;
    }
  };
}

export function ProgressPage() {
  const t = useTranslation();
  const getGradeBadge = useGradeBadge();
  const getStatusBadge = useStatusBadge();
  const [historyPage, setHistoryPage] = useState(1);
  const [errorDetail, setErrorDetail] = useState<ErrorQuestionDetailDto | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const openErrorDetail = async (questionId: string) => {
    setLoadingDetail(true);
    try {
      const detail = await progressApi.errorDetail(questionId);
      setErrorDetail(detail);
    } finally {
      setLoadingDetail(false);
    }
  };

  const { data: topics, isLoading: loadingTopics } = useQuery({
    queryKey: ["progress-topics"],
    queryFn: progressApi.topics,
  });

  const { data: errors, isLoading: loadingErrors } = useQuery({
    queryKey: ["progress-errors"],
    queryFn: progressApi.errors,
  });

  const { data: history, isLoading: loadingHistory } = useQuery({
    queryKey: ["progress-history", historyPage],
    queryFn: () => progressApi.history({ page: historyPage, pageSize: 20 }),
  });

  const { data: dashboard } = useQuery({ queryKey: ["dashboard"], queryFn: progressApi.dashboard });

  const dayLabels = DAY_LABELS_KEY.map((k) => t[k]);
  const weeklyData = mapWeekly(dashboard?.weeklyActivity, dayLabels);
  const weakTopics = dashboard?.weakTopics ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t.progress}</h1>
        <p className="text-muted-foreground mt-1">{t.yourResults}</p>
      </div>

      {/* Summary — solved / correct / wrong + mastery (moved here from the dashboard) */}
      {dashboard && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {[
              { num: dashboard.totalAnswered, suffix: "", cap: t.statSolved, color: "var(--app-ink)" },
              { num: Math.round(dashboard.accuracyPercent), suffix: "%", cap: t.statCorrect, color: "var(--app-green)" },
              { num: Math.max(0, dashboard.totalAnswered - dashboard.totalCorrect), suffix: "", cap: t.statWrong, color: "var(--app-amber)" },
            ].map((s, i) => (
              <div key={i} style={{ background: "var(--app-surface)", border: "1px solid var(--app-line)", borderRadius: 16, padding: "14px 12px" }}>
                <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-.03em", color: s.color, fontFamily: "'JetBrains Mono', monospace", lineHeight: 1 }}>{s.num}{s.suffix}</div>
                <div style={{ marginTop: 5, fontSize: 13, color: "var(--app-muted)", fontWeight: 500 }}>{s.cap}</div>
              </div>
            ))}
          </div>
          {(() => {
            const total = dashboard.totalQuestions;
            const covered = dashboard.coveredQuestions;
            const mastered = dashboard.masteredQuestions;
            const mPct = total > 0 ? Math.round((mastered / total) * 100) : 0;
            const cPct = total > 0 ? Math.round((covered / total) * 100) : 0;
            const bar = (pct: number, grad: string) => (
              <div style={{ height: 8, borderRadius: 4, background: "var(--app-track)", overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", borderRadius: 4, background: grad, transition: "width 1s cubic-bezier(.4,0,.2,1)" }} />
              </div>
            );
            return (
              <div style={{ padding: 18, borderRadius: 16, background: "var(--app-surface)", border: "1px solid var(--app-line)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 16 }}>
                  <span style={{ fontSize: 15, fontWeight: 600, color: "var(--app-muted)" }}>{t.masteryTitle}</span>
                  <span style={{ fontSize: 23, fontWeight: 800, color: "var(--app-teal)", fontFamily: "'JetBrains Mono', monospace" }}>
                    {mastered}<span style={{ color: "var(--app-dim)", fontSize: 14 }}> / {total}</span>
                  </span>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--app-muted)", marginBottom: 6 }}>
                    <span>{t.masteredLabel}</span><span>{mPct}%</span>
                  </div>
                  {bar(mPct, "linear-gradient(90deg,var(--app-teal-light),var(--app-teal))")}
                </div>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--app-muted)", marginBottom: 6 }}>
                    <span>{t.coveredLabel}</span><span>{cPct}%</span>
                  </div>
                  {bar(cPct, "linear-gradient(90deg,var(--app-blue),#8b5cf6)")}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      <Tabs defaultValue="topics">
        <TabsList className="flex w-full justify-start overflow-x-auto sm:grid sm:grid-cols-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TabsTrigger value="topics" className="flex-shrink-0 sm:flex-1 text-xs sm:text-sm whitespace-nowrap">{t.topicsProgress}</TabsTrigger>
          <TabsTrigger value="errors" className="flex-shrink-0 sm:flex-1 text-xs sm:text-sm whitespace-nowrap">{t.errorsAnalysis}</TabsTrigger>
          <TabsTrigger value="history" className="flex-shrink-0 sm:flex-1 text-xs sm:text-sm whitespace-nowrap">{t.history}</TabsTrigger>
          <TabsTrigger value="activity" className="flex-shrink-0 sm:flex-1 text-xs sm:text-sm whitespace-nowrap">{t.activityTab}</TabsTrigger>
        </TabsList>

        {/* Topics */}
        <TabsContent value="topics">
          {loadingTopics ? (
            <PageLoader />
          ) : (
            <div className="space-y-3">
              {topics?.map((topic) => (
                <Card key={topic.topicId}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm">{topic.topicName}</span>
                          {getGradeBadge(topic.grade)}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {topic.correctCount}/{topic.totalAnswered} {t.correctShort}
                        </p>
                        <Progress
                          value={topic.accuracyPercent}
                          className="h-2 mt-2"
                        />
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className={cn(
                          "text-xl font-bold",
                          topic.accuracyPercent >= 85 ? "text-emerald-400" :
                          topic.accuracyPercent >= 65 ? "text-cyan-400" :
                          topic.accuracyPercent >= 40 ? "text-amber-400" : "text-red-400"
                        )}>
                          {topic.accuracyPercent.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {topics?.length === 0 && (
                <Card>
                  <CardContent className="text-center py-12 text-muted-foreground">
                    Hali mavzular bo'yicha ma'lumot yo'q
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* Errors */}
        <TabsContent value="errors">
          {loadingErrors ? (
            <PageLoader />
          ) : (
            <div className="space-y-3">
              {errors?.map((item, i) => (
                <Card
                  key={item.questionId}
                  className="cursor-pointer transition-all hover:border-primary/40 hover:shadow-md"
                  onClick={() => openErrorDetail(item.questionId)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.2)" }}>
                        <span className="font-bold text-xs" style={{ color: "#f87171" }}>{i + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{item.questionText}</p>
                        <p className="text-xs text-muted-foreground mt-1">{item.topicName}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="destructive" className="text-xs">
                            {item.errorCount} {t.mistakes}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {item.errorRatePercent.toFixed(0)}% {t.mistakes}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {errors?.length === 0 && (
                <Card>
                  <CardContent className="text-center py-12 text-muted-foreground">
                    Hali xatolar yo'q 🎉
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* History */}
        <TabsContent value="history">
          {loadingHistory ? (
            <PageLoader />
          ) : (
            <div className="space-y-3">
              {history?.items.map((item) => (
                <Card key={item.id}>
                  <CardContent className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">{getFlowLabel(item.flow)}</span>
                        {getStatusBadge(item.status)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {item.finishedAt
                          ? format(new Date(item.finishedAt), "dd.MM.yyyy HH:mm")
                          : format(new Date(item.startedAt), "dd.MM.yyyy HH:mm")}
                      </p>
                    </div>
                    {item.correctCount !== null && item.correctCount !== undefined && (
                      <div className="text-right">
                        <p className="text-lg font-bold">
                          {item.correctCount}/{item.totalQuestions}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {Math.round((item.correctCount / item.totalQuestions) * 100)}%
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}

              {/* Pagination */}
              {history && history.totalCount > history.pageSize && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                    disabled={historyPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {historyPage} / {Math.ceil(history.totalCount / history.pageSize)}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setHistoryPage((p) => p + 1)}
                    disabled={historyPage >= Math.ceil(history.totalCount / history.pageSize)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {history?.items.length === 0 && (
                <Card>
                  <CardContent className="text-center py-12 text-muted-foreground">
                    Hali test topshirilmagan
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* Weekly activity */}
        <TabsContent value="activity">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-base font-semibold">{t.weeklyActivity}</h2>
                <span className="text-xs text-muted-foreground px-3 py-1 rounded-md bg-muted">{t.last7Days}</span>
              </div>

              {!dashboard ? (
                <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                  <span className="text-4xl mb-3">📊</span>
                  <p className="text-sm">{t.noStatsYet}</p>
                </div>
              ) : (
                <>
                  {/* Bar chart */}
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 200, paddingBottom: 28, position: "relative" }}>
                    <div style={{ position: "absolute", left: 0, top: 0, bottom: 28, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                      {[100, 75, 50, 25, 0].map((v) => (
                        <span key={v} style={{ fontSize: 9, color: "var(--app-dim)", fontFamily: "'JetBrains Mono', monospace" }}>{v}%</span>
                      ))}
                    </div>
                    {[0, 25, 50, 75, 100].map((v) => (
                      <div key={v} style={{ position: "absolute", left: 28, right: 0, bottom: `${28 + (v / 100) * 160}px`, borderBottom: "1px solid var(--app-line)" }} />
                    ))}
                    <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flex: 1, marginLeft: 34, height: 160 }}>
                      {weeklyData.map((d, i) => (
                        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                          <div style={{ width: "100%", maxWidth: 44, borderRadius: 6, height: d.correct > 0 ? `${(d.correct / 100) * 148}px` : "3px", background: d.correct > 0 ? "linear-gradient(180deg,var(--app-teal),#6366f1)" : "var(--app-line)", boxShadow: d.correct > 0 ? "0 0 16px hsl(var(--primary) / 0.15)" : "none", position: "relative", transition: "height 1s cubic-bezier(0.4,0,0.2,1)" }}>
                            {d.correct > 0 && (
                              <div style={{ position: "absolute", top: -20, left: "50%", transform: "translateX(-50%)", fontSize: 9, fontWeight: 600, color: "var(--app-teal)", fontFamily: "'JetBrains Mono', monospace", whiteSpace: "nowrap" }}>{d.correct}%</div>
                            )}
                          </div>
                          <span style={{ fontSize: 10, color: d.tests > 0 ? "var(--app-muted)" : "var(--app-dim)", fontWeight: 500 }}>{d.day}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Weak topics */}
                  {weakTopics.length > 0 && (
                    <div className="mt-5 pt-5 border-t border-border/60">
                      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">{t.weakTopicsLabel}</h3>
                      <div className="flex flex-col gap-3">
                        {weakTopics.slice(0, 6).map((topic, i) => (
                          <div key={i}>
                            <div className="flex justify-between mb-1.5">
                              <span className="text-sm text-muted-foreground">{topic.topicName}</span>
                              <span className="text-xs font-mono text-red-400">{topic.accuracyPercent.toFixed(0)}%</span>
                            </div>
                            <MiniBar value={topic.accuracyPercent} color="#ef4444" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Error question detail modal */}
      <Dialog open={!!errorDetail || loadingDetail} onOpenChange={(o) => { if (!o) { setErrorDetail(null); } }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          {loadingDetail && !errorDetail ? (
            <div className="flex items-center justify-center py-12"><PageLoader /></div>
          ) : errorDetail && (
            <>
              <DialogHeader>
                <p className="text-xs text-muted-foreground mb-1">{errorDetail.topicName}</p>
                <DialogTitle className="text-base leading-relaxed">{errorDetail.questionText}</DialogTitle>
              </DialogHeader>

              {errorDetail.imageUrl && (
                <img src={errorDetail.imageUrl} alt="" className="w-full max-h-56 object-contain rounded-lg bg-muted" />
              )}

              <div className="space-y-2 mt-2">
                {errorDetail.answers.map((answer, i) => {
                  const isCorrect = answer.isCorrect;
                  const isChosen = errorDetail.lastChosenAnswerId === answer.id;
                  return (
                    <div
                      key={answer.id}
                      className={cn(
                        "p-4 rounded-lg border-2 text-sm",
                        isCorrect && "border-emerald-500/50 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300",
                        isChosen && !isCorrect && "border-red-500/50 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300",
                        !isCorrect && !isChosen && "border-border opacity-50"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          "flex-shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold",
                          isCorrect && "border-emerald-600 bg-emerald-600 text-white",
                          isChosen && !isCorrect && "border-red-600 bg-red-600 text-white",
                          !isCorrect && !isChosen && "border-muted-foreground/20"
                        )}>
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span className="flex-1">{answer.text}</span>
                        {isCorrect && <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />}
                        {isChosen && !isCorrect && <XCircle className="h-4 w-4 text-red-400 flex-shrink-0" />}
                      </div>
                    </div>
                  );
                })}
              </div>

              {errorDetail.explanation && (
                <div className="mt-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
                  <p className="text-xs font-semibold text-primary mb-1">{t.correct}:</p>
                  <p className="text-sm text-muted-foreground">{errorDetail.explanation}</p>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
