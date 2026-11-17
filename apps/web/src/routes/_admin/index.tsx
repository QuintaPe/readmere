import { useState, useEffect } from "react";
import { getAdminStats, getAdminTimeline } from "@/modules/admin/stats";
import { PageHeader } from "@/components/PageHeader";
import { Figure, FigureRow } from "@/components/Figure";
import { BarSeries } from "@/components/BarSeries";
import { Section } from "@/components/Section";
import { Skeleton } from "@/components/ui/skeleton";

interface AdminStats {
  users: number;
  books: number;
  words: number;
  decks: number;
}
interface TimelinePoint {
  day: string;
  count: number;
}
interface Timeline {
  newUsers: TimelinePoint[];
  newWords: TimelinePoint[];
  newBooks: TimelinePoint[];
}

function mergeTimeline(timeline: Timeline) {
  const map: Record<
    string,
    { day: string; usuarios: number; palabras: number; libros: number }
  > = {};
  const addPoints = (
    pts: TimelinePoint[],
    key: "usuarios" | "palabras" | "libros",
  ) => {
    pts.forEach((p) => {
      if (!map[p.day])
        map[p.day] = { day: p.day, usuarios: 0, palabras: 0, libros: 0 };
      map[p.day][key] = Number(p.count);
    });
  };
  addPoints(timeline.newUsers, "usuarios");
  addPoints(timeline.newWords, "palabras");
  addPoints(timeline.newBooks, "libros");
  // Rellena con ceros los días sin actividad: si solo llegan los días con
  // datos, la curva une puntos lejanos e inventa subidas y bajadas.
  const days = Object.keys(map).sort();
  if (days.length === 0) return [];
  const out: (typeof map)[string][] = [];
  const end = new Date(`${days[days.length - 1]}T12:00`);
  const start = new Date(end);
  start.setDate(start.getDate() - 29);
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    out.push(map[key] ?? { day: key, usuarios: 0, palabras: 0, libros: 0 });
  }
  return out;
}

// Tres series con escalas muy distintas (las palabras se cuentan por
// cientos, los usuarios por unidades): en una sola gráfica la de usuarios
// quedaba aplastada contra el eje. Una pequeña gráfica por serie.
const SERIES = [
  { key: "usuarios", title: "Usuarios nuevos" },
  { key: "palabras", title: "Palabras guardadas" },
  { key: "libros", title: "Libros subidos" },
] as const;

/** "2026-11-16" → "16 nov" */
function shortDay(day: string) {
  return new Date(`${day}T12:00`).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
  });
}

export default function AdminIndexPage() {
  const [stats, setStats] = useState<AdminStats | undefined>();
  const [timeline, setTimeline] = useState<Timeline | undefined>();

  useEffect(() => {
    getAdminStats().then(setStats).catch(() => {});
    getAdminTimeline().then(setTimeline).catch(() => {});
  }, []);

  const chartData = timeline ? mergeTimeline(timeline) : [];

  const cards = [
    { label: "Usuarios", value: stats?.users },
    { label: "Libros", value: stats?.books },
    { label: "Palabras", value: stats?.words },
    { label: "Mazos", value: stats?.decks },
  ];

  return (
    <div className="page page-wide space-y-8">
      <PageHeader
        eyebrow="Administración"
        title="Resumen"
        subtitle="Estadísticas globales de la plataforma"
      />

      {/* Cifras como en el Inicio de la app: sin cajas ni iconos */}
      <FigureRow>
        {cards.map(({ label, value }) => (
          <Figure key={label} label={label} value={value ?? "—"} />
        ))}
      </FigureRow>

      <section className="space-y-5">
        <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2.5">
          <h2 className="eyebrow">Actividad · últimos 30 días</h2>
          {chartData.length > 0 && (
            <span className="text-micro text-muted-foreground figures">
              {shortDay(chartData[0].day)} –{" "}
              {shortDay(chartData[chartData.length - 1].day)}
            </span>
          )}
        </div>
        {!timeline ? (
          <div className="grid gap-6 lg:grid-cols-3">
            {SERIES.map((s) => (
              <Skeleton key={s.key} className="h-52 rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {SERIES.map(({ key, title }) => {
              const sum = chartData.reduce((acc, d) => acc + d[key], 0);
              return (
                <Section
                  key={key}
                  title={title}
                  note={
                    <span className="figures">
                      {sum} en total
                    </span>
                  }
                >
                  <BarSeries
                    className="h-28"
                    emptyLabel="Sin actividad en este periodo"
                    data={chartData.map((d, i) => ({
                      key: d.day,
                      value: d[key],
                      tooltip: `${shortDay(d.day)}: ${d[key]}`,
                      emphasis: i === chartData.length - 1,
                    }))}
                  />
                </Section>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
