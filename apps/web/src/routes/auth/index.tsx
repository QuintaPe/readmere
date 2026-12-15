import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Trans, useTranslation } from "@/i18n";
import { Mail, Lock, User, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasToken } from "@/auth/auth-storage";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuthForm } from "./hooks/useAuthForm";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

const Wordmark = () => <BrandLogo size="md" to="/" />;

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const PASSWORD_MIN = 6;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mensaje de error bajo el campo, enlazado con aria-describedby. */
function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="text-xs text-destructive">
      {children}
    </p>
  );
}

type FieldProps = React.ComponentProps<typeof Input> & {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  error?: string;
};

function Field({ id, label, icon: Icon, error, ...props }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={id}
          className="h-11 pl-10 aria-invalid:border-destructive/70"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
        />
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

function PasswordField({ id, autoComplete, placeholder, value, onChange, onBlur, error }: {
  id: string;
  autoComplete: string;
  placeholder: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: () => void;
  error?: string;
}) {
  const { t } = useTranslation("auth");
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{t("fields.password")}</Label>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={id}
          type={show ? "text" : "password"}
          className="h-11 px-10 aria-invalid:border-destructive/70"
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
          minLength={PASSWORD_MIN}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShow((s) => !s)}
          aria-label={show ? t("hidePassword") : t("showPassword")}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground touch:right-0.5 touch:p-3"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

export default function AuthPage() {
  const { t } = useTranslation(["auth", "validation"]);
  const authenticated = hasToken();
  const {
    email, setEmail, password, setPassword, name, setName, loading, signIn, signUp,
  } = useAuthForm();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  // Un campo se valida al salir de él (no mientras se escribe por primera vez)
  const [touched, setTouched] = useState({ email: false, password: false });
  const touch = (f: keyof typeof touched) => () =>
    setTouched((s) => (s[f] ? s : { ...s, [f]: true }));

  if (authenticated) return <Navigate to="/dashboard" replace />;

  const emailError = !touched.email
    ? undefined
    : !email.trim()
      ? t("validation:required")
      : !EMAIL_RE.test(email.trim())
        ? t("validation:email")
        : undefined;
  const passwordError = !touched.password
    ? undefined
    : !password
      ? t("validation:required")
      : password.length < PASSWORD_MIN
        ? t("validation:passwordMinLength", { count: PASSWORD_MIN })
        : undefined;

  const heading =
    tab === "signin"
      ? { title: t("signInHeading"), sub: t("signInSub") }
      : { title: t("signUpHeading"), sub: t("signUpSub") };

  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[1.05fr_1fr]">

      {/* ── Brand panel ─────────────────────────────────────────────────────── */}
      <aside className="relative hidden overflow-hidden border-r border-border/40 bg-sidebar md:flex md:flex-col md:justify-between md:p-14">

        <div className="relative z-10">
          <Wordmark />
        </div>

        <div className="relative z-10 max-w-md">
          <span aria-hidden className="block font-display text-[96px] leading-[0.4] text-primary/20">
            “
          </span>
          <p className="mt-4 font-display text-[31px] font-medium leading-[1.2] tracking-tight text-balance xl:text-[38px]">
            <Trans
              t={t}
              i18nKey="brandPromoQuote"
              components={{
                muted: <span className="text-muted-foreground" />,
                em: <span className="italic text-primary" />,
              }}
            />
          </p>
          <p className="mt-6 text-sm text-muted-foreground">
            {t("brandPromoAttribution", { appName: "Readmere" })}
          </p>

          {/* Muestra del producto: la misma escena que la portada de la
              landing, en pequeño. Decorativa. */}
          <div aria-hidden className="card-elevated mt-12 max-w-sm -rotate-[0.6deg] rounded-lg">
            <p className="px-5 pt-4 font-serif text-sm leading-[1.8] text-foreground/75">
              …there came through the open door the heavy scent of the{" "}
              <mark className="rounded-[3px] bg-primary/20 px-[3px] text-primary">
                lilac
              </mark>
              , or the more delicate perfume…
            </p>
            <div className="mx-4 mb-4 mt-3 flex items-baseline gap-2 rounded-md border border-primary/25 bg-primary/[0.06] px-3 py-2.5">
              <span className="font-serif font-semibold">lilac</span>
              <span className="text-micro text-muted-foreground">/ˈlaɪlək/</span>
              <span className="truncate text-sm">{t("landing:demo.translation")}</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs uppercase tracking-[0.2em] text-muted-foreground/70">
          {t("brandFeatures")}
        </p>
      </aside>

      {/* ── Form ────────────────────────────────────────────────────────────── */}
      <main className="flex items-center justify-center px-6 py-12">
        <div className="rise w-full max-w-sm">
          <div className="mb-10 md:hidden">
            <Wordmark />
          </div>

          <h1 className="font-display text-[32px] font-medium leading-tight tracking-tight">
            {heading.title}
          </h1>
          <p className="mt-2 text-reading text-muted-foreground">{heading.sub}</p>

          <Button
            type="button"
            variant="outline"
            className="mt-8 flex h-11 w-full items-center gap-2.5"
            onClick={() => { window.location.href = `${API_BASE}/api/auth/google`; }}
          >
            <GoogleIcon />
            {t("continueWithGoogle")}
          </Button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/60" />
            </div>
            <div className="relative flex justify-center text-micro uppercase tracking-[0.18em]">
              <span className="bg-background px-3 text-muted-foreground">{t("orWithEmail")}</span>
            </div>
          </div>

          <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup")}>
            {/* flex-1: cada pestaña ocupa media barra (con `grid` chocaba con el
                inline-flex del componente y quedaban apiñadas en el centro) */}
            <TabsList className="w-full touch:h-11">
              <TabsTrigger value="signin" className="flex-1 touch:h-full">{t("tabSignIn")}</TabsTrigger>
              <TabsTrigger value="signup" className="flex-1 touch:h-full">{t("tabSignUp")}</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-5">
              <form onSubmit={signIn} className="space-y-4">
                <Field id="e1" label={t("fields.email")} icon={Mail} type="email" autoComplete="email"
                  placeholder={t("fields.emailPlaceholder")}
                  value={email} onChange={(e) => setEmail(e.target.value)} required
                  onBlur={touch("email")} error={emailError} />
                <PasswordField id="p1" autoComplete="current-password"
                  placeholder={t("fields.passwordPlaceholder")}
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  onBlur={touch("password")} error={passwordError} />
                <Button type="submit" disabled={loading} className="h-11 w-full font-semibold">
                  {loading ? t("signInButtonLoading") : t("signInButton")}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="mt-5">
              <form onSubmit={signUp} className="space-y-4">
                <Field id="n2" label={t("fields.name")} icon={User} autoComplete="name" placeholder={t("fields.namePlaceholder")}
                  value={name} onChange={(e) => setName(e.target.value)} />
                <Field id="e2" label={t("fields.email")} icon={Mail} type="email" autoComplete="email"
                  placeholder={t("fields.emailPlaceholder")}
                  value={email} onChange={(e) => setEmail(e.target.value)} required
                  onBlur={touch("email")} error={emailError} />
                <PasswordField id="p2" autoComplete="new-password"
                  placeholder={t("fields.newPasswordPlaceholder")}
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  onBlur={touch("password")} error={passwordError} />
                <Button type="submit" disabled={loading} className="h-11 w-full font-semibold">
                  {loading ? t("signUpButtonLoading") : t("signUpButton")}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <p className="mt-8 text-center text-xs text-muted-foreground/70">
            {t("footerPerks")}
            <Link to="/" viewTransition className="underline-offset-4 hover:text-foreground hover:underline">
              {t("backToHome")}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
