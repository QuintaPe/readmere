import { Check } from "lucide-react";
import { buildWeek } from "../lib/dashboard-picks";
import { useTranslation } from "@/i18n";

interface WeekStreakProps {
  sessions: Array<{ day: string; reviews: number; wordsAdded: number }>;
  /** Meta diaria (acciones): un día que la cumple se marca completo. */
  goal: number;
  loading?: boolean;
}

/**
 * La semana como una fila de círculos, como el calendario de una libreta:
 * apenas un punto si no hubo actividad, a medio entintar si la hubo y con marca si se
 * cumplió la meta. Sustituye a las barras, que vacías parecían un hueco.
 */
export default function WeekStreak({ sessions, goal, loading }: WeekStreakProps) {
  const { t, i18n } = useTranslation("dashboard");
  const week = buildWeek(sessions);
  // Nombre y letra del día en el idioma de la interfaz (L M X… / M T W…)
  const dayName = (date: string, style: "long" | "narrow") =>
    new Intl.DateTimeFormat(i18n.language, { weekday: style }).format(
      new Date(`${date}T12:00`),
    );
  const active = week.filter((d) => d.total > 0).length;

  return (
    <div>
      <ol className="grid grid-cols-7 gap-1 sm:gap-2" aria-label={t("week.aria")}>
        {week.map((d) => {
          const met = d.total >= goal;
          const label = `${d.isToday ? t("week.today") : dayName(d.date, "long")}: ${
            d.total === 0 ? t("week.none") : t("week.actions", { count: d.total })
          }${met ? `, ${t("week.goalMet")}` : ""}`;
          return (
            <li key={d.date} className="flex flex-col items-center gap-2" aria-label={label} title={label}>
              <span
                className={`relative grid aspect-square w-full max-w-11 place-items-center rounded-full transition-colors ${
                  loading
                    ? "bg-muted"
                    : met
                      ? "bg-highlight text-[oklch(0.2_0.02_60)]"
                      : d.total > 0
                        ? "bg-highlight/30"
                        : "bg-muted/60"
                } ${d.isToday ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}
              >
                {!loading && met && <Check className="h-4 w-4" strokeWidth={2.5} />}
                {!loading && !met && d.total > 0 && (
                  <span className="text-micro font-semibold figures">{d.total}</span>
                )}
                {/* Día sin actividad: un punto de tinta, no un círculo
                    punteado que parecía algo sin cargar */}
                {!loading && d.total === 0 && (
                  <span aria-hidden className="size-1 rounded-full bg-foreground/30" />
                )}
              </span>
              <span
                className={`text-micro figures ${
                  d.isToday ? "font-semibold text-primary" : "text-muted-foreground"
                }`}
              >
                {dayName(d.date, "narrow").toUpperCase()}
              </span>
            </li>
          );
        })}
      </ol>
      {!loading && (
        <p className="mt-4 text-sm text-muted-foreground">
          {active === 0
            ? t("week.summaryNone")
            : active === 7
              ? t("week.summaryAll")
              : t("week.summary", { count: active })}
        </p>
      )}
    </div>
  );
}
