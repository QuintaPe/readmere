import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { Figure, FigureRow } from "@/components/Figure";
import { ProgressRule } from "@/components/ProgressRule";
import { BarSeries } from "@/components/BarSeries";
import { Section, Chapter } from "@/components/Section";
import { useStatsData, PERIODS, type Period } from "./hooks/useStatsData";
import { useTranslation } from "@/i18n";

const PERIOD_KEY = "stats_period";

// Intensidad del heatmap en 4 escalones sobre el color primario.
// Las variables del tema son colores oklch completos, de ahí color-mix.
function heatColor(total: number, max: number): string {
  if (total === 0) return "var(--muted)";
  const t = total / max;
  const pct = t < 0.25 ? 30 : t < 0.5 ? 55 : t < 0.75 ? 80 : 100;
  return `color-mix(in oklab, var(--primary) ${pct}%, transparent)`;
}

const STATUS_ROWS = [
  ["new", "bg-status-new"],
  ["learning", "bg-status-learning"],
  ["known", "bg-status-known"],
  ["ignored", "bg-status-ignored"],
] as const;

function readPeriod(): Period {
  try {
    const n = Number(localStorage.getItem(PERIOD_KEY));
    return (PERIODS as readonly number[]).includes(n) ? (n as Period) : 30;
  } catch {
    return 30;
  }
}

/** Cada cuántos días se rotula una fecha bajo las barras. */
const LABEL_EVERY: Record<Period, number> = { 7: 1, 30: 7, 90: 14 };

export default function StatsPage() {
  const { t, i18n } = useTranslation(["dashboard", "study"]);
  const [period, setPeriod] = useState<Period>(readPeriod);
  const {
    loading,
    isEmpty,
    byStatus,
    total,
    totals,
    days,
    activeDays,
    books,
    forecast,
    heatWeeks,
    maxHeat,
    retention,
    hardest,
  } = useStatsData(period);

  function choosePeriod(p: Period) {
    setPeriod(p);
    try {
      localStorage.setItem(PERIOD_KEY, String(p));
    } catch {
      /* solo para esta visita */
    }
  }

  const shortDate = (day: string) =>
    new Date(`${day}T12:00`).toLocaleDateString(i18n.language, {
      day: "numeric",
      month: "numeric",
    });
  // Rotula hacia atrás desde hoy, para que el último día siempre lleve fecha
  const dayLabel = (i: number) =>
    (days.length - 1 - i) % LABEL_EVERY[period] === 0
      ? shortDate(days[i].day)
      : undefined;

  const retentionTone =
    retention === null
      ? ""
      : retention >= 85
        ? "bg-success"
        : retention >= 70
          ? "bg-warning"
          : "bg-destructive";

  const periodPicker = (
    <div
      role="radiogroup"
      aria-label={t("stats.period")}
      className="flex rounded-lg border border-border bg-muted p-1"
    >
      {PERIODS.map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={period === p}
          aria-label={t("stats.periodOptionLabel", { count: p })}
          onClick={() => choosePeriod(p)}
          className={`rounded-md px-3 py-1 text-xs font-medium figures transition-colors touch:py-2 ${
            period === p
              ? "bg-background text-foreground ring-1 ring-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t("stats.periodOption", { count: p })}
        </button>
      ))}
    </div>
  );

  return (
    <div className="page page-wide space-y-10">
      <PageHeader
        eyebrow={t("stats.lastDays", { count: period })}
        title={t("stats.title")}
        actions={!loading && !isEmpty ? periodPicker : undefined}
      />

      {loading ? (
        <div aria-busy="true" className="space-y-8">
          <Skeleton className="h-24 rounded-none" />
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-52 rounded-lg" />
            <Skeleton className="h-52 rounded-lg" />
          </div>
          <Skeleton className="h-60 rounded-lg" />
        </div>
      ) : isEmpty ? (
        <EmptyState
          variant="plain"
          title={t("stats.empty.title")}
          actions={
            <Link
              to="/lector"
              viewTransition
              className={buttonVariants({ className: "gap-2" })}
            >
              <BookOpen className="h-4 w-4" /> {t("stats.empty.cta")}
            </Link>
          }
        >
          {t("stats.empty.body")}
        </EmptyState>
      ) : (
        <>
          <FigureRow className="rise">
            <Figure label={t("stats.figures.reviews")} value={totals.reviews} />
            <Figure label={t("stats.figures.added")} value={totals.added} />
            <Figure
              label={t("stats.figures.reading")}
              value={totals.minutes}
              unit={t("stats.minutes")}
            />
            <Figure label={t("stats.figures.activeDays")} value={activeDays} />
          </FigureRow>

          <Chapter n="I" title={t("stats.chapters.activity")}>
            {/* Dos series, cada una con su escala: sumadas, los repasos
                tapaban por completo las palabras añadidas. */}
            <Section title={t("stats.daily")}>
              <p className="eyebrow mb-2 flex items-center gap-2">
                <span aria-hidden className="h-2 w-2 rounded-[2px] bg-primary/60" />
                {t("stats.reviewsSeries")}
              </p>
              <BarSeries
                className="h-28"
                showValues
                emptyLabel={t("common:chartEmpty")}
                data={days.map((d) => ({
                  key: d.day,
                  value: d.reviews,
                  tooltip: t("stats.seriesTooltip", {
                    day: shortDate(d.day),
                    count: d.reviews,
                  }),
                }))}
              />
              <p className="eyebrow mb-2 mt-6 flex items-center gap-2">
                <span aria-hidden className="h-2 w-2 rounded-[2px] bg-primary/60" />
                {t("stats.addedSeries")}
              </p>
              <BarSeries
                className="h-20"
                emptyLabel={t("common:chartEmpty")}
                data={days.map((d, i) => ({
                  key: d.day,
                  value: d.added,
                  label: dayLabel(i),
                  tooltip: t("stats.seriesTooltip", {
                    day: shortDate(d.day),
                    count: d.added,
                  }),
                }))}
              />
            </Section>

            <div className="grid gap-6 lg:grid-cols-2">
              <Section
                title={t("stats.forecast")}
                note={t("stats.forecastNote", { count: forecast[0]?.count ?? 0 })}
              >
                <BarSeries
                  className="h-32"
                  emptyLabel={t("common:chartEmpty")}
                  data={forecast.map((f, i) => ({
                    key: f.day,
                    value: f.count,
                    label: i === 0 ? t("stats.today") : f.day.slice(8),
                    tooltip: t("stats.cards", { day: shortDate(f.day), count: f.count }),
                    emphasis: i === 0,
                  }))}
                />
              </Section>

              <Section
                title={t("stats.consistency")}
                note={t("stats.consistencyNote")}
              >
                {/* Las semanas reparten el ancho: celdas cuadradas que crecen
                    con la tarjeta en vez de quedarse en un rincón. */}
                <div className="flex gap-[3px]">
                  {heatWeeks.map((week, wi) => (
                    <div key={wi} className="flex min-w-0 max-w-5 flex-1 flex-col gap-[3px]">
                      {week.map((d) => (
                        <div
                          key={d.day}
                          className="aspect-square w-full rounded-[2px]"
                          style={{ background: heatColor(d.total, maxHeat) }}
                          title={t("stats.activity", {
                            day: shortDate(d.day),
                            count: d.total,
                          })}
                        />
                      ))}
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-end gap-1.5 text-micro text-muted-foreground">
                  {t("stats.less")}
                  {[0, 0.2, 0.45, 0.7, 1].map((v) => (
                    <div
                      key={v}
                      className="h-[10px] w-[10px] rounded-[2px]"
                      style={{ background: heatColor(v * maxHeat, maxHeat) }}
                    />
                  ))}
                  {t("stats.more")}
                </div>
              </Section>
            </div>
          </Chapter>

          <Chapter n="II" title={t("stats.chapters.memory")}>
            {/* Sin datos de retención queda una sola tarjeta: ocupa el ancho */}
            <div className="grid gap-6 lg:grid-cols-2 lg:[&>*:only-child]:col-span-2">
              {retention !== null && (
                <Section
                  title={t("stats.retention")}
                  note={t("stats.lastDays", { count: period })}
                >
                  <p className="font-display text-5xl font-medium leading-none figures">
                    {retention}
                    <span className="ml-1 font-sans text-lg font-normal text-muted-foreground">
                      %
                    </span>
                  </p>
                  <ProgressRule
                    className="mt-4"
                    value={retention}
                    barClassName={retentionTone}
                    label={t("stats.retention")}
                  />
                  <p className="mt-3 text-sm text-muted-foreground">
                    {retention >= 85
                      ? t("stats.retentionGood")
                      : retention >= 70
                        ? t("stats.retentionOk")
                        : t("stats.retentionLow")}
                  </p>
                </Section>
              )}

              <Section title={t("stats.vocabStatus")}>
                {/* Una sola barra apilada: se lee la proporción de un vistazo */}
                <div className="flex h-2 gap-[2px] overflow-hidden rounded-full">
                  {STATUS_ROWS.map(([k, color]) =>
                    byStatus[k] > 0 ? (
                      <div
                        key={k}
                        className={color}
                        style={{ width: `${(byStatus[k] / total) * 100}%` }}
                      />
                    ) : null,
                  )}
                </div>
                <dl className="mt-4 grid gap-x-8 divide-y divide-border text-sm sm:grid-cols-2 sm:divide-y-0">
                  {STATUS_ROWS.map(([k, color]) => {
                    const n = byStatus[k];
                    const pct = Math.round((n / total) * 100);
                    return (
                      <div key={k} className="flex items-center gap-3 py-2 sm:border-b sm:border-border">
                        <span
                          aria-hidden
                          className={`h-2 w-2 shrink-0 rounded-full ${color}`}
                        />
                        <dt className="flex-1">{t(`study:statusPlural.${k}`)}</dt>
                        <dd className="figures">
                          {n}
                          <span className="ml-2 inline-block w-10 text-right text-muted-foreground">
                            {pct} %
                          </span>
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </Section>
            </div>

            <Section title={t("stats.hardest")} note={t("stats.hardestNote")}>
              {hardest.length === 0 ? (
                <p className="font-display text-sm italic text-muted-foreground">
                  {t("stats.hardestEmpty")}
                </p>
              ) : (
                <ul className="grid gap-x-8 sm:grid-cols-2">
                  {hardest.map((w) => (
                    <li key={w.id} className="border-b border-border">
                      <Link
                        to={`/vocabulario?word=${w.id}`}
                        viewTransition
                        className="group flex items-baseline gap-3 py-2.5 outline-none focus-visible:bg-accent"
                      >
                        <span className="shrink-0 font-display text-lg font-medium group-hover:text-primary">
                          {w.term}
                        </span>
                        <span className="prose-reading min-w-0 flex-1 truncate text-sm text-muted-foreground">
                          {w.translation || "—"}
                        </span>
                        <span className="shrink-0 text-xs text-warning figures">
                          {t("stats.lapses", { count: w.srsLapses })}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 self-center text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </Chapter>

          {books.length > 0 && (
            <Chapter n="III" title={t("stats.chapters.reading")}>
              <Section title={t("stats.readingProgress")}>
                <ul className="divide-y divide-border">
                  {books.map((b) => {
                    const pct = Math.round((b.progress || 0) * 100);
                    return (
                      <li key={b.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="mb-2 flex justify-between gap-4 text-sm">
                          <Link
                            to={`/lector/${b.id}`}
                            viewTransition
                            className="truncate font-display font-medium hover:text-primary"
                          >
                            {b.title}
                          </Link>
                          <span className="shrink-0 text-muted-foreground figures">
                            {pct} %
                          </span>
                        </div>
                        <ProgressRule value={pct} label={b.title} />
                      </li>
                    );
                  })}
                </ul>
              </Section>
            </Chapter>
          )}
        </>
      )}
    </div>
  );
}
