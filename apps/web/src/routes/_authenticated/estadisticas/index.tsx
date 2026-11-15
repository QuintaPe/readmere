import type { ReactNode } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { Figure, FigureRow } from "@/components/Figure";
import { ProgressRule } from "@/components/ProgressRule";
import { BarSeries } from "@/components/BarSeries";
import { useStatsData } from "./hooks/useStatsData";

// Intensidad del heatmap en 4 escalones sobre el color primario.
// Las variables del tema son colores oklch completos, de ahí color-mix.
function heatColor(total: number, max: number): string {
  if (total === 0) return "var(--muted)";
  const t = total / max;
  const pct = t < 0.25 ? 30 : t < 0.5 ? 55 : t < 0.75 ? 80 : 100;
  return `color-mix(in oklab, var(--primary) ${pct}%, transparent)`;
}

const STATUS_ROWS = [
  ["new", "Nuevas", "bg-status-new"],
  ["learning", "Aprendiendo", "bg-status-learning"],
  ["known", "Conocidas", "bg-status-known"],
  ["ignored", "Ignoradas", "bg-status-ignored"],
] as const;

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card-elevated rounded-lg p-6">
      <h2 className="font-display text-xl font-medium">{title}</h2>
      {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function StatsPage() {
  const {
    loading,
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
  } = useStatsData();

  const retentionTone =
    retention === null
      ? ""
      : retention >= 85
        ? "bg-success"
        : retention >= 70
          ? "bg-warning"
          : "bg-destructive";

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10">
      <PageHeader eyebrow="Últimos 30 días" title="Estadísticas" />

      {loading ? (
        <div aria-busy="true" className="space-y-8">
          <Skeleton className="h-24 rounded-none" />
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-52 rounded-lg" />
            <Skeleton className="h-52 rounded-lg" />
          </div>
          <Skeleton className="h-60 rounded-lg" />
        </div>
      ) : (
        <>

          <FigureRow className="rise">
            <Figure label="Repasos" value={totals.reviews} />
            <Figure label="Palabras añadidas" value={totals.added} />
            <Figure label="Leyendo" value={totals.minutes} unit="min" />
            <Figure label="Días activos" value={activeDays} />
          </FigureRow>

          <div className="grid gap-6 lg:grid-cols-2">
            {retention !== null && (
              <Section title="Retención" note="Últimos 30 días">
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
                  label="Retención"
                />
                <p className="mt-3 text-sm text-muted-foreground">
                  {retention >= 85
                    ? "Buen equilibrio: recuerdas la mayoría de lo programado."
                    : retention >= 70
                      ? "Aceptable. Si baja más, revisa las palabras marcadas como difíciles."
                      : "Baja: demasiadas olvidadas. Reduce cartas nuevas por día o repasa las difíciles."}
                </p>
              </Section>
            )}

            <Section title="Estado del vocabulario">
              {/* Una sola barra apilada: se lee la proporción de un vistazo */}
              <div className="flex h-2 gap-[2px] overflow-hidden rounded-full">
                {STATUS_ROWS.map(([k, , color]) =>
                  byStatus[k] > 0 ? (
                    <div
                      key={k}
                      className={color}
                      style={{ width: `${(byStatus[k] / total) * 100}%` }}
                    />
                  ) : null,
                )}
              </div>
              <dl className="mt-4 divide-y divide-border text-sm">
                {STATUS_ROWS.map(([k, label, color]) => {
                  const n = byStatus[k];
                  const pct = Math.round((n / total) * 100);
                  return (
                    <div key={k} className="flex items-center gap-3 py-2">
                      <span
                        aria-hidden
                        className={`h-2 w-2 shrink-0 rounded-full ${color}`}
                      />
                      <dt className="flex-1">{label}</dt>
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

          <Section title="Actividad diaria">
            <BarSeries
              className="h-40"
              data={days.map((d) => ({
                key: d.day,
                value: d.reviews + d.added,
                tooltip: `${d.day}: ${d.reviews + d.added}`,
              }))}
            />
            <div className="mt-2 flex justify-between text-[10px] text-muted-foreground figures">
              <span>{days[0]?.day.slice(5)}</span>
              <span>{days[days.length - 1]?.day.slice(5)}</span>
            </div>
          </Section>

          <Section
            title="Próximos repasos"
            note={`${forecast[0]?.count ?? 0} cartas pendientes hoy · próximos 14 días`}
          >
            <BarSeries
              className="h-32"
              data={forecast.map((f, i) => ({
                key: f.day,
                value: f.count,
                label: i === 0 ? "Hoy" : f.day.slice(8),
                tooltip: `${f.day}: ${f.count} cartas`,
                emphasis: i === 0,
              }))}
            />
          </Section>

          <Section title="Constancia" note="Últimas 26 semanas">
            <div className="flex gap-[3px] overflow-x-auto pb-1">
              {heatWeeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-[3px]">
                  {week.map((d) => (
                    <div
                      key={d.day}
                      className="h-[11px] w-[11px] rounded-[2px]"
                      style={{ background: heatColor(d.total, maxHeat) }}
                      title={`${d.day}: ${d.total} ${d.total === 1 ? "actividad" : "actividades"}`}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[10px] text-muted-foreground">
          Menos
              {[0, 0.2, 0.45, 0.7, 1].map((t) => (
                <div
                  key={t}
                  className="h-[10px] w-[10px] rounded-[2px]"
                  style={{ background: heatColor(t * maxHeat, maxHeat) }}
                />
              ))}
          Más
            </div>
          </Section>

          {books.length > 0 && (
            <Section title="Progreso de lectura">
              <ul className="divide-y divide-border">
                {books.map((b, i) => {
                  const pct = Math.round((b.progress || 0) * 100);
                  return (
                    <li key={i} className="py-3 first:pt-0 last:pb-0">
                      <div className="mb-2 flex justify-between gap-4 text-sm">
                        <span className="truncate font-display font-medium">
                          {b.title}
                        </span>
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
          )}
        </>
      )}
    </div>
  );
}
