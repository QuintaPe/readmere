import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Volume2, Plus, MousePointer2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hasToken } from "@/auth/auth-storage";
import { BrandLogo } from "@/components/BrandLogo";
import { Ripple } from "@/components/Ripple";
import { Trans, useTranslation, UI_LANGUAGES } from "@/i18n";

// Palabras del cuaderno de muestra: son datos del ejemplo (un lector de
// habla hispana leyendo en inglés), no texto de la interfaz.
const SAVED_WORDS = [
  { w: "ephemeral",  t: "efímero",    known: false },
  { w: "melancholy", t: "melancolía", known: true  },
  { w: "solitude",   t: "soledad",    known: false },
];

// Claves de las secciones en el namespace `landing`
const STEPS = ["s1", "s2", "s3"] as const;
const FAQ = ["q1", "q2", "q3", "q4", "q5"] as const;

/** Cambio de idioma compacto para la barra de la landing: ES · EN. */
function LanguageToggle() {
  const { i18n } = useTranslation();
  return (
    <div className="flex items-center rounded-full border border-border/70 p-0.5 text-micro font-semibold uppercase tracking-[0.12em]">
      {UI_LANGUAGES.map((l) => {
        const active = i18n.language === l.code;
        return (
          <button
            key={l.code}
            type="button"
            lang={l.code}
            aria-pressed={active}
            aria-label={l.label}
            onClick={() => i18n.changeLanguage(l.code)}
            className={`rounded-full px-2 py-1 transition-colors touch:px-3 touch:py-2 ${
              active
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {l.code}
          </button>
        );
      })}
    </div>
  );
}

export default function Landing() {
  const { t } = useTranslation("landing");
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (hasToken()) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-background antialiased">

      {/* ── Nav ─────────────────────────────────────────────────────────────── */}
      <header
        className={`sticky top-0 z-50 transition-colors duration-250 ${
          scrolled
            ? "border-b border-border/50 bg-background/80 backdrop-blur-md"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <BrandLogo size="sm" />
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#como-funciona" className="transition-colors hover:text-foreground">
              {t("nav.how")}
            </a>
            <a href="#preguntas" className="transition-colors hover:text-foreground">
              {t("nav.faq")}
            </a>
          </nav>
          <div className="flex items-center gap-1.5">
            <LanguageToggle />
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground max-sm:hidden" asChild>
              <Link to="/auth" viewTransition>
                {t("nav.signIn")}
              </Link>
            </Button>
            <Button size="sm" className="rounded-full px-5" asChild>
              <Link to="/auth" viewTransition>{t("nav.signUp")}</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────────────────────── */}
      <section className="paper-grain relative overflow-hidden">

        <div className="relative z-10 mx-auto max-w-6xl px-6 pb-20 pt-16 md:pt-24">
          <div className="grid items-center gap-x-12 gap-y-16 md:grid-cols-[1.05fr_0.95fr]">

            {/* ── Copy ──────────────────────────────────────────────────────── */}
            <div className="hero-stagger flex flex-col gap-7">
              <div className="flex items-center gap-3">
                <span className="text-primary">✳</span>
                <span className="eyebrow">{t("hero.eyebrow")}</span>
              </div>

              <h1
                className="font-display text-[46px] font-medium leading-[1.12] tracking-tight text-balance pb-5 md:pb-9 md:text-[62px]"
              >
                {t("hero.title")}
                <br />
                <span className="relative italic text-primary">
                  {t("hero.titleEm")}
                  <Ripple className="absolute -bottom-[0.08em] left-0 h-[0.36em] w-full overflow-visible text-primary/55" />
                </span>
                .
              </h1>

              <p className="dropcap max-w-md text-lg leading-relaxed text-muted-foreground">
                {t("hero.lead")}
              </p>

              <div className="flex flex-col gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Button size="lg" className="group gap-2 rounded-full px-7 text-reading font-semibold" asChild>
                    <Link to="/auth" viewTransition>
                      {t("hero.cta")}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </Button>
                  <span className="text-sm text-muted-foreground/80">
                    {t("hero.ctaNote")}
                  </span>
                </div>
              </div>

              {/* Languages — concrete, not a fabricated metric */}
              <div className="mt-3 flex items-baseline gap-4 border-t border-border/50 pt-5">
                <span className="eyebrow shrink-0">{t("hero.readIn")}</span>
                <p className="font-serif text-reading italic text-foreground/70">
                  {t("hero.languages")}
                </p>
              </div>
            </div>

            {/* ── Reading surface — the real product, annotated in the margin ── */}
            <div className="rise relative mx-auto w-full max-w-md" style={{ animationDelay: "200ms" }}>
              {/* marginalia: the one detail that says "a person made this" */}
              <div className="rise pointer-events-none absolute -left-4 -top-9 z-20 hidden rotate-[-5deg] md:block lg:-left-16" style={{ animationDelay: "400ms" }}>
                <span className="font-serif text-reading italic text-primary/90">
                  {t("demo.marginalia1")}
                  <br />
                  {t("demo.marginalia2")}
                </span>
                <svg width="56" height="40" viewBox="0 0 56 40" fill="none" className="mt-1 text-primary/70">
                  <path d="M3 2C9 22 26 35 53 33" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="1 5" />
                  <path d="M45 28l9 5-10 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              {/* page stacked behind, for depth without glow-blobs */}
              <div className="absolute inset-x-3 -bottom-3 top-3 -rotate-[2.2deg] rounded-lg border border-border/60 bg-card/60" />

              <div className="relative overflow-hidden rounded-lg border border-border bg-card shadow-[0_30px_70px_-28px_rgb(60_40_20/0.35)] dark:shadow-[0_30px_70px_-20px_rgb(0_0_0/0.75)]">
                {/* page header */}
                <div className="flex items-center justify-between border-b border-border/40 px-6 pt-5 pb-3">
                  <span className="font-serif text-sm italic text-muted-foreground">
                    The Picture of Dorian Gray
                  </span>
                  <span className="text-micro tabular-nums text-muted-foreground/60">{t("demo.page")}</span>
                </div>

                {/* book text */}
                <div className="px-6 py-5">
                  <p className="font-serif text-reading leading-[1.85] text-foreground/80">
                    The studio was filled with the rich odour of roses, and when the
                    light summer wind stirred amidst the trees of the garden, there came
                    through the open door the heavy scent of the{" "}
                    <mark className="relative cursor-pointer rounded-[3px] bg-primary/20 px-[3px] text-primary">
                      lilac
                      <MousePointer2 className="cursor-tap pointer-events-none absolute -bottom-3.5 -right-2.5 h-4 w-4 fill-foreground text-foreground drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" />
                    </mark>
                    , or the more delicate perfume of the pink-flowering thorn.
                  </p>
                </div>

                {/* lookup card */}
                <div className="mx-5 mb-5 overflow-hidden rounded-md border border-primary/25 bg-primary/[0.06]">
                  <div className="flex items-start justify-between px-4 pt-4 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-lg font-semibold">lilac</span>
                        <span className="text-xs text-muted-foreground">/ˈlaɪlək/</span>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-micro font-medium text-muted-foreground">
                          {t("demo.pos")}
                        </span>
                      </div>
                      <p className="mt-1.5 text-reading font-semibold">{t("demo.translation")}</p>
                      <p className="mt-0.5 text-xs italic text-muted-foreground">
                        “…the heavy scent of the lilac”
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={t("demo.listen")}
                      className="mt-0.5 rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex gap-2 border-t border-primary/15 px-4 py-3">
                    <button className="flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground">
                      <Plus className="h-3.5 w-3.5" /> {t("demo.save")}
                    </button>
                    <button className="rounded-lg px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted">
                      {t("demo.know")}
                    </button>
                  </div>
                </div>

                {/* vocab list */}
                <div className="border-t border-border/40 px-5 py-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-micro font-semibold uppercase tracking-[0.18em] text-muted-foreground/60">
                      {t("demo.notebook")}
                    </p>
                    <span className="text-micro text-muted-foreground/50">{t("demo.session")}</span>
                  </div>
                  <div className="space-y-1.5">
                    {SAVED_WORDS.map(({ w, t: tr, known }) => (
                      <div key={w} className="flex items-center justify-between rounded-lg bg-background/40 px-3 py-2.5">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-serif text-sm font-semibold">{w}</span>
                          <span className="text-xs text-muted-foreground">{tr}</span>
                        </div>
                        <span className={`text-micro font-semibold ${known ? "text-success" : "text-primary/90"}`}>
                          {known ? t("demo.mastered") : t("demo.reviewing")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* reading progress — a real detail of the product */}
                <div className="h-1 w-full bg-muted/60">
                  <div className="h-full w-[34%] bg-primary/80" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Philosophy epigraph ─────────────────────────────────────────────── */}
      <section className="border-y border-border/40">
        <div className="mx-auto grid max-w-5xl gap-6 px-6 py-20 md:grid-cols-[auto_1fr] md:gap-12">
          <span className="eyebrow pt-3">{t("idea.eyebrow")}</span>
          <div>
            <p className="font-display text-[28px] font-medium leading-[1.28] tracking-tight md:text-[40px]">
              <Trans
                t={t}
                i18nKey="idea.quote"
                components={{
                  muted: <span className="text-muted-foreground" />,
                  em: <span className="italic text-primary" />,
                }}
              />
            </p>
            <p className="mt-6 text-sm text-muted-foreground">{t("idea.coda")}</p>
          </div>
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────────────────────── */}
      <section id="como-funciona" className="mx-auto max-w-5xl scroll-mt-20 px-6 py-24">
        <div className="mb-12 flex items-baseline gap-4">
          <span className="font-display text-reading text-primary/70">I</span>
          <span className="eyebrow">{t("how.eyebrow")}</span>
          <span className="h-px flex-1 bg-border/50" />
        </div>
        <h2 className="mb-14 max-w-2xl font-display text-3xl font-medium tracking-tight md:text-[40px]">
          {t("how.title")}
        </h2>

        <div className="divide-y divide-border/40 border-y border-border/40">
          {STEPS.map((k, i) => (
            <div key={k} className="group grid gap-4 py-9 md:grid-cols-[auto_1fr] md:gap-12">
              <span className="font-display text-4xl font-medium text-primary/70 md:text-5xl">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="max-w-2xl">
                <h3 className="text-xl font-semibold tracking-tight">{t(`how.${k}.title`)}</h3>
                <p className="mt-2.5 text-reading leading-relaxed text-muted-foreground">{t(`how.${k}.desc`)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── What's inside ───────────────────────────────────────────────────── */}
      <section className="border-t border-border/40">
        <div className="mx-auto max-w-5xl px-6 py-24">
          <div className="mb-14 flex items-baseline gap-4">
            <span className="font-display text-reading text-primary/70">II</span>
            <span className="eyebrow">{t("inside.eyebrow")}</span>
            <span className="h-px flex-1 bg-border/50" />
          </div>

          <div className="grid gap-x-12 gap-y-14 md:grid-cols-3">
            {STEPS.map((k, i) => (
              <div key={k} className="flex flex-col">
                <div className="flex items-center gap-3">
                  <span className="font-display text-reading text-primary/70">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="eyebrow">{t(`inside.${k}.label`)}</span>
                </div>
                <h3 className="mt-4 font-display text-[23px] font-medium leading-snug tracking-tight">
                  {t(`inside.${k}.title`)}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(`inside.${k}.desc`)}</p>
                <p className="mt-5 whitespace-pre-wrap border-t border-border/40 pt-4 text-xs leading-relaxed text-foreground/55">
                  {t(`inside.${k}.meta`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────────────────────── */}
      <section id="preguntas" className="scroll-mt-14 border-t border-border/40">
        <div className="mx-auto max-w-5xl px-6 py-24">
          <div className="mb-14 flex items-baseline gap-4">
            <span className="font-display text-reading text-primary/70">III</span>
            <span className="eyebrow">{t("faq.eyebrow")}</span>
            <span className="h-px flex-1 bg-border/50" />
          </div>
          <div className="divide-y divide-border/40 border-y border-border/40">
            {FAQ.map((k) => (
              <div key={k} className="grid gap-2 py-7 md:grid-cols-[0.9fr_1.1fr] md:gap-12">
                <h3 className="font-display text-lg font-medium tracking-tight">
                  {t(`faq.${k}.q`)}
                </h3>
                <p className="max-w-xl text-reading leading-relaxed text-muted-foreground">{t(`faq.${k}.a`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA — editorial closing spread ────────────────────────────── */}
      <section className="border-t border-border/40 bg-background">
        <div className="mx-auto max-w-5xl px-6 py-28">
          {/* El mismo arranque que el hero (✳ + versalitas): el ornamento
              suelto parecía un carácter perdido. */}
          <div className="mb-10 flex items-center gap-3">
            <span className="text-primary">✳</span>
            <span className="eyebrow">{t("cta.eyebrow")}</span>
          </div>

          <div className="grid gap-x-14 gap-y-9 md:grid-cols-[1.15fr_0.85fr] md:items-end">
            <h2 className="font-display text-[40px] font-medium leading-[1.06] tracking-tight text-balance md:text-[60px]">
              {t("cta.title")}
            </h2>

            <div className="flex flex-col items-start gap-6 md:pb-2">
              <p className="max-w-sm text-base leading-relaxed text-muted-foreground">
                {t("cta.body")}
              </p>

              <Button size="lg" className="group gap-2 rounded-full px-9 text-base font-semibold" asChild>
                <Link to="/auth" viewTransition>
                  {t("hero.cta")}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>

              <div className="flex flex-col gap-2 text-sm">
                <span className="text-muted-foreground/70">{t("cta.note")}</span>
                <span className="text-muted-foreground">
                  {t("cta.haveAccount")}{" "}
                  <Link to="/auth" viewTransition className="font-medium text-primary underline-offset-4 hover:underline">
                    {t("cta.signIn")}
                  </Link>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <footer className="border-t border-border/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground sm:flex-row">
          <BrandLogo size="sm" />
          <span className="text-muted-foreground/70">{t("footer.tagline")}</span>
          <Link to="/auth" viewTransition className="flex items-center gap-1 py-2 font-medium text-primary hover:underline">
            {t("footer.start")} <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </footer>

    </div>
  );
}
