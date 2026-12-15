import { useState, useEffect } from "react";
import { useAuth } from "@/auth/auth-context";
import { listWords } from "@/modules/words";
import { listBooks } from "@/modules/books";
import { listStudySessions } from "@/modules/study-sessions";
import { listReviewLogs, type ReviewLog } from "@/modules/review-logs";
import type { StudySession } from "@/types";

interface SessionTotals {
  reviews: number;
  added: number;
  minutes: number;
}

// Constructores de series ancladas a "ahora", fuera del hook: leer el reloj
// durante el render viola las reglas de pureza de React (react-hooks/purity).

/** Periodos que se pueden elegir en la página (días). */
export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];
const MAX_PERIOD = 90;

/** Inicio del periodo: como día ("2026-11-10") y como instante ISO. */
function periodBounds(period: number) {
  const now = Date.now();
  return {
    fromDay: new Date(now - (period - 1) * 86400000).toISOString().slice(0, 10),
    fromIso: new Date(now - period * 86400000).toISOString(),
  };
}

/** Actividad por día de los últimos `n` días (huecos a cero). */
function buildLastDays(sessions: StudySession[], n: number) {
  const days: Array<{ day: string; reviews: number; added: number; minutes: number }> = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const s = sessions.find((x) => x.day === d);
    days.push({
      day: d,
      reviews: s?.reviews ?? 0,
      added: s?.wordsAdded ?? 0,
      minutes: s?.readingMinutes ?? 0,
    });
  }
  return days;
}

/** Previsión: cuántas cartas vencen cada uno de los próximos 14 días.
 * El día 0 acumula también las atrasadas (todas caen "hoy" al repasar). */
function buildForecast(scheduled: Array<{ srsDue: string }>) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const forecast: Array<{ day: string; count: number }> = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(Date.now() + i * 86400000).toISOString().slice(0, 10);
    const count = scheduled.filter((w) => {
      const due = w.srsDue.slice(0, 10);
      return i === 0 ? due <= todayStr : due === d;
    }).length;
    forecast.push({ day: d, count });
  }
  return forecast;
}

/** Heatmap tipo GitHub: últimas 26 semanas en columnas, lunes arriba. */
function buildHeatWeeks(allSessions: StudySession[]) {
  const byDay = new Map<string, number>();
  for (const s of allSessions) byDay.set(s.day, s.reviews + (s.wordsAdded ?? 0));
  const dow = (new Date().getDay() + 6) % 7; // lunes = 0
  const heatDays: Array<{ day: string; total: number }> = [];
  const back = 25 * 7 + dow; // desde el lunes de hace 25 semanas hasta hoy
  for (let i = back; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    heatDays.push({ day: d, total: byDay.get(d) ?? 0 });
  }
  const heatWeeks: Array<Array<{ day: string; total: number }>> = [];
  for (let i = 0; i < heatDays.length; i += 7)
    heatWeeks.push(heatDays.slice(i, i + 7));
  return { heatWeeks, maxHeat: Math.max(1, ...heatDays.map((d) => d.total)) };
}

/** Las que más se resisten: más fallos primero (solo las que fallaron). */
function buildHardest(words: Awaited<ReturnType<typeof listWords>>) {
  return words
    .filter((w) => w.status !== "ignored" && w.srsLapses > 0)
    .sort((a, b) => b.srsLapses - a.srsLapses || a.term.localeCompare(b.term))
    .slice(0, 6);
}

export function useStatsData(period: Period = 30) {
  const { user } = useAuth();
  const [words, setWords] = useState<Awaited<ReturnType<typeof listWords>>>([]);
  const [allSessions, setAllSessions] = useState<StudySession[]>([]);
  const [books, setBooks] = useState<Awaited<ReturnType<typeof listBooks>>>([]);
  const [reviewLogs, setReviewLogs] = useState<ReviewLog[]>([]);
  // Sin esto la página pintaba ceros y gráficas vacías hasta recibir datos.
  const [loading, setLoading] = useState(true);

  // Se pide el periodo más largo una vez; los cortos se recortan aquí.
  useEffect(() => {
    Promise.all([
      listWords().catch(() => []),
      listStudySessions().catch((): StudySession[] => []),
      listBooks().catch(() => []),
      listReviewLogs(MAX_PERIOD).catch((): ReviewLog[] => []),
    ]).then(([w, s, b, r]) => {
      setWords(w);
      setAllSessions(s);
      setBooks(b);
      setReviewLogs(r);
      setLoading(false);
    });
  }, [user.id]);

  const { fromDay, fromIso } = periodBounds(period);
  const sessions = allSessions.filter((x) => x.day >= fromDay);
  const periodLogs = reviewLogs.filter((r) => r.reviewedAt >= fromIso);

  const byStatus = {
    new: words.filter((w) => w.status === "new").length,
    learning: words.filter((w) => w.status === "learning").length,
    known: words.filter((w) => w.status === "known").length,
    ignored: words.filter((w) => w.status === "ignored").length,
  };
  const total = words.length || 1;

  const totals = sessions.reduce<SessionTotals>(
    (a, s) => ({
      reviews: a.reviews + s.reviews,
      added: a.added + (s.wordsAdded ?? 0),
      minutes: a.minutes + (s.readingMinutes ?? 0),
    }),
    { reviews: 0, added: 0, minutes: 0 },
  );

  const days = buildLastDays(sessions, period);
  const maxBar = Math.max(1, ...days.map((d) => d.reviews + d.added));

  const activeDays = sessions.filter(
    (s) => s.reviews + (s.wordsAdded ?? 0) > 0,
  ).length;

  const scheduled = words.filter(
    (w) => w.status !== "ignored" && w.srsReps > 0,
  );
  const forecast = buildForecast(scheduled);
  const maxForecast = Math.max(1, ...forecast.map((f) => f.count));

  const { heatWeeks, maxHeat } = buildHeatWeeks(allSessions);

  // Retención: % de repasos NO fallados ("De nuevo" = rating 0) en 30 días.
  // null hasta que haya un mínimo de datos para que el número signifique algo.
  const retention =
    periodLogs.length >= 10
      ? Math.round(
        (periodLogs.filter((r) => r.rating > 0).length / periodLogs.length) *
            100,
      )
      : null;

  const hardest = buildHardest(words);
  // Cuenta nueva: ni palabras ni ninguna sesión registrada.
  const isEmpty = words.length === 0 && allSessions.length === 0;

  return {
    loading,
    retention,
    reviewLogCount: periodLogs.length,
    hardest,
    isEmpty,
    forecast,
    maxForecast,
    heatWeeks,
    maxHeat,
    words,
    sessions,
    books,
    byStatus,
    total,
    totals,
    days,
    maxBar,
    activeDays,
  };
}
