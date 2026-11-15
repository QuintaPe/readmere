import { Link } from "react-router-dom";
import { ArrowRight, Flame } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { BookCover } from "@/components/BookCover";
import { Figure, FigureRow } from "@/components/Figure";
import { ProgressRule } from "@/components/ProgressRule";
import Last7Chart from "./components/Last7Chart";
import { useDashboardData } from "./hooks/useDashboardData";
import { useAuth } from "@/auth/auth-context";
import { usePrefetch } from "@/lib/prefetch";

function todayLabel() {
  const s = new Intl.DateTimeFormat("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function Dashboard() {
  const { data, goal, todayDone, goalPct } = useDashboardData();
  const { user } = useAuth();
  usePrefetch("reader", "flashcards");

  const firstName = (data?.profile?.displayName || user?.email || "").split(
    /[\s@]/,
  )[0];

  const hour = new Date().getHours();
  const greeting =
    hour < 13 ? "Buenos días" : hour < 20 ? "Buenas tardes" : "Buenas noches";

  const streak = data?.profile?.streakCurrent ?? 0;
  const longest = data?.profile?.streakLongest ?? 0;
  const due = data?.dueCount ?? 0;
  const [current, ...others] = data?.books ?? [];
  const currentPct = Math.round((current?.progress || 0) * 100);
  const remaining = Math.max(0, goal - todayDone);

  // Mientras llegan los datos, un esqueleto con la forma real de la página.
  // Antes se pintaba ya el estado vacío ("Aún no has abierto ningún libro",
  // ceros) y luego saltaba al contenido: un parpadeo engañoso.
  if (!data) {
    return (
      <div
        aria-busy="true"
        className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:px-6 sm:py-10"
      >
        <PageHeader
          eyebrow={todayLabel()}
          title={firstName ? `${greeting}, ${firstName}` : greeting}
        />
        <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
          <div>
            <Skeleton className="h-3 w-28" />
            <div className="mt-4 flex gap-5 sm:gap-7">
              <Skeleton className="aspect-[2/3] w-28 shrink-0 rounded-[3px] sm:w-36" />
              <div className="flex-1 space-y-3 pt-1">
                <Skeleton className="h-8 w-4/5" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          </div>
          <Skeleton className="h-64 rounded-lg" />
        </div>
        <Skeleton className="h-24 rounded-none" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow={todayLabel()}
        title={firstName ? `${greeting}, ${firstName}` : greeting}
        actions={
          streak > 0 ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Flame className="h-4 w-4 text-highlight" />
              <span className="font-display text-xl font-medium text-foreground figures">
                {streak}
              </span>
              {streak === 1 ? "día seguido" : "días seguidos"}
            </p>
          ) : undefined
        }
      />

      {/* ── Sigue leyendo + Hoy ─────────────────────────────────────────── */}
      <div className="rise grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
        <section
          aria-labelledby="dash-reading"
          className={
            current
              ? "card-elevated relative isolate overflow-hidden rounded-lg p-5 sm:p-7"
              : undefined
          }
        >
          {/* Ambiente del libro: su propia portada, muy difuminada, tiñe el
              bloque con sus colores (como la carátula tras un reproductor). */}
          {current?.coverPath && (
            <>
              <img
                src={current.coverPath}
                alt=""
                aria-hidden
                className="pointer-events-none absolute inset-0 -z-10 h-full w-full scale-150 object-cover opacity-25 blur-3xl saturate-150 dark:opacity-30"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-card via-card/80 to-card/40"
              />
            </>
          )}
          <p id="dash-reading" className="eyebrow">
            {current ? "Sigue leyendo" : "Tu biblioteca"}
          </p>
          {current ? (
            <div className="mt-4 flex gap-5 sm:gap-7">
              <Link
                to={`/lector/${current.id}`}
                viewTransition
                state={{ coverPath: current.coverPath, title: current.title }}
                tabIndex={-1}
                aria-hidden
                className="w-28 shrink-0 transition-transform duration-300 hover:-translate-y-1 sm:w-36"
              >
                <BookCover
                  title={current.title}
                  author={current.author}
                  src={current.coverPath}
                />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <h2 className="font-display text-2xl font-medium leading-tight line-clamp-3 sm:text-[2rem]">
                  {current.title}
                </h2>
                <p className="mt-1.5 truncate text-sm text-muted-foreground">
                  {current.author || "Sin autor"}
                </p>
                <div className="mt-auto pt-5">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground figures">
                    <ProgressRule value={currentPct} />
                    <span className="shrink-0">{currentPct} %</span>
                  </div>
                  <Link
                    to={`/lector/${current.id}`}
                    viewTransition
                    state={{
                      coverPath: current.coverPath,
                      title: current.title,
                    }}
                    className={buttonVariants({ className: "mt-4 gap-2" })}
                  >
                    {currentPct > 0 ? "Continuar" : "Empezar a leer"}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <h2 className="font-display text-2xl font-medium leading-tight sm:text-[2rem]">
                Aún no has abierto ningún libro
              </h2>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Sube un EPUB y toca las palabras que no conozcas: de ahí salen
                tus repasos.
              </p>
              <Link
                to="/lector"
                viewTransition
                className={buttonVariants({ className: "mt-5 gap-2" })}
              >
                Ir a la biblioteca <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </section>

        <section
          aria-labelledby="dash-today"
          className="card-elevated flex flex-col rounded-lg p-6"
        >
          <p id="dash-today" className="eyebrow">
            Hoy
          </p>
          <p className="mt-3 font-display text-5xl font-medium leading-none figures">
            {due}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {due === 1
              ? "tarjeta para repasar"
              : due === 0
                ? "Nada pendiente: estás al día."
                : "tarjetas para repasar"}
          </p>
          <Link
            to="/flashcards"
            viewTransition
            className={buttonVariants({
              variant: due > 0 ? "default" : "outline",
              className: "mt-5 w-full justify-between",
            })}
          >
            {due > 0 ? "Empezar el repaso" : "Repaso libre"}
            <ArrowRight className="h-4 w-4" />
          </Link>

          <div className="mt-6 border-t border-border pt-5">
            <div className="flex items-baseline justify-between text-sm">
              <span>Meta diaria</span>
              <span className="figures">
                <span className="font-semibold">{todayDone}</span>
                <span className="text-muted-foreground"> / {goal}</span>
              </span>
            </div>
            <ProgressRule
              className="mt-3"
              value={goalPct}
              barClassName={goalPct >= 100 ? "bg-success" : "bg-highlight"}
              label="Meta diaria"
            />
            <p className="mt-2.5 text-xs text-muted-foreground">
              {goalPct >= 100
                ? "Meta de hoy completada."
                : `Te ${remaining === 1 ? "queda 1 acción" : `quedan ${remaining} acciones`} para completarla.`}
            </p>
          </div>
        </section>
      </div>

      {/* ── Cifras ──────────────────────────────────────────────────────── */}
      <FigureRow>
        <Figure
          label="Vocabulario"
          value={data?.totalWords ?? 0}
          hint="palabras guardadas"
        />
        <Figure
          label="Racha actual"
          value={streak}
          unit={streak === 1 ? "día" : "días"}
        />
        <Figure
          label="Racha récord"
          value={longest}
          unit={longest === 1 ? "día" : "días"}
        />
        <Figure label="Hechas hoy" value={todayDone} hint="repasos y palabras" />
      </FigureRow>

      {/* ── Semana + otros libros ───────────────────────────────────────── */}
      <div
        className={
          others.length > 0
            ? "grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-12"
            : "grid"
        }
      >
        <section aria-labelledby="dash-week">
          <div className="flex items-baseline justify-between">
            <h2 id="dash-week" className="font-display text-xl font-medium">
              Esta semana
            </h2>
            <Link
              to="/estadisticas"
              viewTransition
              className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Ver estadísticas
            </Link>
          </div>
          <div className="mt-5">
            <Last7Chart data={data?.last7 ?? []} loading={!data} />
          </div>
        </section>

        {others.length > 0 && (
          <section aria-labelledby="dash-shelf">
            <div className="flex items-baseline justify-between">
              <h2 id="dash-shelf" className="font-display text-xl font-medium">
                También en tu mesilla
              </h2>
              <Link
                to="/lector"
                viewTransition
                className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Ver todos
              </Link>
            </div>
            <ul className="mt-3 divide-y divide-border">
              {others.map((b) => {
                const pct = Math.round((b.progress || 0) * 100);
                return (
                  <li key={b.id}>
                    <Link
                      to={`/lector/${b.id}`}
                      viewTransition
                      state={{ coverPath: b.coverPath, title: b.title }}
                      className="group flex items-center gap-4 py-3"
                    >
                      <span className="w-10 shrink-0">
                        <BookCover
                          title={b.title}
                          src={b.coverPath}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-[15px] font-medium group-hover:text-primary">
                          {b.title}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {b.author || "Sin autor"}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground figures">
                        {pct} %
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
