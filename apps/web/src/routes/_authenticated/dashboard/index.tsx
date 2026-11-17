import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Flame } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { BookCover } from "@/components/BookCover";
import { Figure, FigureRow } from "@/components/Figure";
import { ProgressRule } from "@/components/ProgressRule";
import WeekStreak from "./components/WeekStreak";
import WordOfTheDay from "./components/WordOfTheDay";
import WelcomeGuide from "./components/WelcomeGuide";
import { shouldShowGuide } from "./lib/onboarding";
import { pickWordOfDay } from "./lib/dashboard-picks";
import { useDashboardData } from "./hooks/useDashboardData";
import { useAuth } from "@/auth/auth-context";
import { usePrefetch } from "@/lib/prefetch";
import { useTranslation } from "@/i18n";

function todayLabel(language: string) {
  const s = new Intl.DateTimeFormat(language, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function Dashboard() {
  const { data, goal, todayDone, goalPct } = useDashboardData();
  const { user } = useAuth();
  const { t, i18n } = useTranslation("dashboard");
  usePrefetch("reader", "flashcards");

  const firstName = (data?.profile?.displayName || user?.email || "").split(
    /[\s@]/,
  )[0];

  const hour = new Date().getHours();
  const greeting = t(
    hour < 13 ? "greeting.morning" : hour < 20 ? "greeting.afternoon" : "greeting.evening",
  );
  const title = firstName ? t("greeting.withName", { greeting, name: firstName }) : greeting;

  const streak = data?.profile?.streakCurrent ?? 0;
  const longest = data?.profile?.streakLongest ?? 0;
  const due = data?.dueCount ?? 0;
  const [current, ...others] = data?.books ?? [];
  const currentPct = Math.round((current?.progress || 0) * 100);
  const remaining = Math.max(0, goal - todayDone);

  const [guideHidden, setGuideHidden] = useState(false);
  const wordOfDay = useMemo(() => pickWordOfDay(data?.words ?? []), [data?.words]);
  const wordBook = wordOfDay?.sourceBookId
    ? data?.allBooks.find((b) => b.id === wordOfDay.sourceBookId)?.title
    : null;

  // Mientras llegan los datos, un esqueleto con la forma real de la página.
  // Antes se pintaba ya el estado vacío ("Aún no has abierto ningún libro",
  // ceros) y luego saltaba al contenido: un parpadeo engañoso.
  if (!data) {
    return (
      <div
        aria-busy="true"
        className="page page-wide space-y-10"
      >
        <PageHeader
          eyebrow={todayLabel(i18n.language)}
          title={title}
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
    <div className="page page-wide space-y-10">
      <PageHeader
        eyebrow={todayLabel(i18n.language)}
        title={title}
        actions={
          streak > 0 ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Flame className="h-4 w-4 text-highlight" />
              <span className="font-display text-xl font-medium text-foreground figures">
                {streak}
              </span>
              {t("streak", { count: streak })}
            </p>
          ) : undefined
        }
      />

      {!guideHidden && shouldShowGuide(data.words.length) && (
        <WelcomeGuide
          books={data.allBooks}
          nativeLanguage={data.profile?.nativeLanguage ?? "es"}
          targetLanguage={data.profile?.targetLanguage ?? "en"}
          onDismiss={() => setGuideHidden(true)}
        />
      )}

      {/* ── Sigue leyendo + Hoy ─────────────────────────────────────────── */}
      <div className="rise grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
        <section
          aria-labelledby="dash-reading"
          className={
            current
              ? "card-elevated rounded-lg p-5 sm:p-7"
              : undefined
          }
        >
          <p id="dash-reading" className="eyebrow">
            {current ? t("reading.continue") : t("reading.library")}
          </p>
          {current ? (
            <div className="mt-4 flex gap-5 sm:gap-7">
              <Link
                to={`/lector/${current.id}`}
                viewTransition
                state={{ coverPath: current.coverPath, title: current.title }}
                tabIndex={-1}
                aria-hidden
                className="w-28 shrink-0 transition-transform duration-250 hover:-translate-y-1 sm:w-36"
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
                  {current.author || t("common:noAuthor")}
                </p>
                <div className="mt-auto pt-5">
                  <div className="flex items-center gap-3 figures">
                    <ProgressRule value={currentPct} />
                    <span className="shrink-0 font-display text-lg font-medium leading-none">
                      {currentPct}
                      <span className="ml-0.5 font-sans text-xs font-normal text-muted-foreground">%</span>
                    </span>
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
                    {currentPct > 0 ? t("reading.continueBtn") : t("reading.startBtn")}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <h2 className="font-display text-2xl font-medium leading-tight sm:text-[2rem]">
                {t("reading.emptyTitle")}
              </h2>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                {t("reading.emptyBody")}
              </p>
              <Link
                to="/lector"
                viewTransition
                className={buttonVariants({ className: "mt-5 gap-2" })}
              >
                {t("reading.goLibrary")} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </section>

        <section
          aria-labelledby="dash-today"
          className="card-elevated flex flex-col rounded-lg p-6"
        >
          <p id="dash-today" className="eyebrow">
            {t("today.title")}
          </p>
          {/* Con repasos pendientes, la cifra manda; sin ellos, un "0" enorme
              se leía como un error: mejor decirlo con palabras. */}
          {due > 0 ? (
            <>
              <p className="mt-3 font-display text-5xl font-medium leading-none figures">
                {due}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("today.due", { count: due })}
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 font-display text-3xl font-medium leading-tight">
                {t("today.allClear")}
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">{t("today.upToDate")}</p>
            </>
          )}
          <Link
            to="/flashcards"
            viewTransition
            className={buttonVariants({
              variant: due > 0 ? "default" : "outline",
              className: "mt-5 w-full justify-between",
            })}
          >
            {due > 0 ? t("today.startReview") : t("today.freeReview")}
            <ArrowRight className="h-4 w-4" />
          </Link>

          <div className="mt-6 border-t border-border pt-5">
            <div className="flex items-baseline justify-between text-sm">
              <span>{t("today.goal")}</span>
              <span className="figures">
                <span className="font-semibold">{todayDone}</span>
                <span className="text-muted-foreground"> / {goal}</span>
              </span>
            </div>
            <ProgressRule
              className="mt-3"
              value={goalPct}
              barClassName={goalPct >= 100 ? "bg-success" : "bg-highlight"}
              label={t("today.goal")}
            />
            <p className="mt-2.5 text-xs text-muted-foreground">
              {goalPct >= 100
                ? t("today.goalDone")
                : t("today.goalLeft", { count: remaining })}
            </p>
          </div>
        </section>
      </div>

      {/* ── Cifras ──────────────────────────────────────────────────────── */}
      {/* Tres cifras: en móvil, en una fila (en dos columnas la tercera
          quedaba huérfana) */}
      <FigureRow className="max-sm:grid-cols-3 max-sm:divide-x max-sm:[&>*]:px-3 max-sm:[&>*:first-child]:pl-0 max-sm:[&>*:last-child]:pr-0 max-sm:[&_.eyebrow]:tracking-[0.1em]">
        <Figure
          label={t("figures.vocabulary")}
          value={data?.totalWords ?? 0}
          hint={t("figures.vocabularyHint")}
        />
        {/* Racha y récord en una sola cifra: eran dos columnas casi iguales
            compitiendo con la racha de la cabecera. */}
        <Figure
          label={t("figures.streak")}
          value={streak}
          unit={t("figures.day", { count: streak })}
          hint={t("figures.recordHint", { count: Math.max(longest, streak) })}
        />
        <Figure
          label={t("figures.doneToday")}
          value={todayDone}
          hint={t("figures.doneTodayHint")}
        />
      </FigureRow>

      {/* ── Semana + palabra del día / otros libros ──────────────────────── */}
      <div
        className={
          others.length > 0 || wordOfDay
            ? "grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-12"
            : "grid"
        }
      >
        <section aria-labelledby="dash-week">
          <div className="flex items-baseline justify-between">
            <h2 id="dash-week" className="font-display text-xl font-medium">
              {t("week.title")}
            </h2>
            <Link
              to="/estadisticas"
              viewTransition
              className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {t("week.seeStats")}
            </Link>
          </div>
          <div className="mt-5">
            <WeekStreak sessions={data.last7} goal={goal} />
          </div>
        </section>

        {(wordOfDay || others.length > 0) && (
          <div className="space-y-10">
            {wordOfDay && <WordOfTheDay word={wordOfDay} bookTitle={wordBook} />}
            {others.length > 0 && (
              <section aria-labelledby="dash-shelf">
                <div className="flex items-baseline justify-between">
                  <h2 id="dash-shelf" className="font-display text-xl font-medium">
                    {t("shelf.title")}
                  </h2>
                  <Link
                    to="/lector"
                    viewTransition
                    className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    {t("shelf.seeAll")}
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
                            <span className="block truncate font-display text-reading font-medium group-hover:text-primary">
                              {b.title}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {b.author || t("common:noAuthor")}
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
        )}
      </div>
    </div>
  );
}
