import { useTranslation } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Save, LogOut, KeyRound, Bot } from "lucide-react";
import { AI_PROVIDERS } from "@/lib/ai.functions";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LANGS, THEMES } from "./constants";
import SettingRow from "./components/SettingRow";
import SettingSection from "./components/SettingSection";
import { useSettingsForm } from "./hooks/useSettingsForm";

// Papel y tinta de cada tema para las miniaturas del selector. Valores fijos
// a propósito: la miniatura enseña el OTRO tema, no puede leer los tokens
// del tema activo.
const THEME_PREVIEW = {
  light: { bg: "oklch(0.972 0.012 85)", ink: "oklch(0.22 0.014 60)" },
  dark: { bg: "oklch(0.165 0.006 70)", ink: "oklch(0.93 0.012 85)" },
} as const;

export default function SettingsPage() {
  const { t } = useTranslation(["settings", "common", "nav"]);
  const {
    user,
    initials,
    displayName,
    setDisplayName,
    nativeLang,
    setNativeLang,
    targetLang,
    setTargetLang,
    dailyGoal,
    setDailyGoal,
    newCardsPerDay,
    setNewCardsPerDay,
    theme,
    setTheme,
    aiProvider,
    setAiProvider,
    aiApiKey,
    setAiApiKey,
    saving,
    save,
    logout,
  } = useSettingsForm();

  const selectedProvider =
    AI_PROVIDERS.find((p) => p.id === aiProvider) ?? AI_PROVIDERS[0];

  // Estado de la IA según lo que hay en el formulario (que refleja
  // localStorage) o las claves por defecto del build.
  const aiConfigured = Boolean(
    aiApiKey ||
      import.meta.env.VITE_GROQ_API_KEY ||
      import.meta.env.VITE_GEMINI_API_KEY,
  );

  return (
    <div className="mx-auto max-w-2xl space-y-10 px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex items-center gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-border bg-card font-display text-xl font-medium text-primary">
          {initials}
        </div>
        <div className="min-w-0">
          <p className="eyebrow">{t("nav:settings")}</p>
          <h1 className="mt-1 truncate font-display text-3xl font-medium leading-tight">
            {displayName || user.email.split("@")[0]}
          </h1>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <SettingSection title={t("settings:sections.account")}>
        <div className="px-4">
          <SettingRow label={t("settings:name")} hint={t("settings:nameHint")}>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              aria-label={t("settings:name")}
              placeholder={t("settings:namePlaceholder")}
              className="h-8 text-sm"
            />
          </SettingRow>
        </div>
      </SettingSection>

      <SettingSection title={t("settings:sections.languages")}>
        <div className="px-4">
          <SettingRow
            label={t("settings:interfaceLanguage")}
            hint={t("settings:interfaceLanguageHint")}
          >
            <LanguageSwitcher className="h-8 text-sm" />
          </SettingRow>
          <SettingRow label={t("settings:nativeLanguage")}>
            <Select value={nativeLang} onValueChange={setNativeLang}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGS.map((l) => (
                  <SelectItem key={l.v} value={l.v}>
                    {l.flag} {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingRow>
          <SettingRow label={t("settings:targetLanguage")}>
            <Select value={targetLang} onValueChange={setTargetLang}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGS.map((l) => (
                  <SelectItem key={l.v} value={l.v}>
                    {l.flag} {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingRow>
        </div>
      </SettingSection>

      <SettingSection title={t("settings:sections.study")}>
        <div className="px-4">
          <SettingRow label={t("settings:dailyGoal")} hint={t("settings:dailyGoalHint")}>
            <div className="space-y-1.5">
              <Slider
                min={5}
                max={200}
                step={5}
                value={[dailyGoal]}
                onValueChange={([v]) => setDailyGoal(v)}
              />
              <p className="text-right text-xs font-semibold text-primary">
                {t("settings:dailyGoalValue", { count: dailyGoal })}
              </p>
            </div>
          </SettingRow>
          <SettingRow
            label={t("settings:newCardsPerDay")}
            hint={t("settings:newCardsPerDayHint")}
          >
            <div className="space-y-1.5">
              <Slider
                min={1}
                max={50}
                step={1}
                value={[newCardsPerDay]}
                onValueChange={([v]) => setNewCardsPerDay(v)}
              />
              <p className="text-right text-xs font-semibold text-primary">
                {t("settings:newCardsPerDayValue", { count: newCardsPerDay })}
              </p>
            </div>
          </SettingRow>
        </div>
      </SettingSection>

      <SettingSection title={t("settings:sections.appearance")}>
        <div className="px-4 py-4">
          <div className="grid grid-cols-3 gap-3">
            {THEMES.map(({ v, icon: Icon }) => (
              <button
                key={v}
                aria-pressed={theme === v}
                onClick={() => setTheme(v)}
                className={`group flex flex-col gap-2 rounded-lg border p-2 text-left text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                  theme === v
                    ? "border-primary text-foreground"
                    : "border-border text-muted-foreground hover:border-foreground/30"
                }`}
              >
                {/* Miniatura: una página en el papel de cada tema */}
                <span
                  aria-hidden
                  className="flex h-14 overflow-hidden rounded-[4px] border border-black/10"
                >
                  {(v === "system" ? ["light", "dark"] : [v]).map((p) => (
                    <span
                      key={p}
                      className="flex flex-1 flex-col justify-center gap-1 px-2"
                      style={{
                        background: THEME_PREVIEW[p as "light" | "dark"].bg,
                      }}
                    >
                      {[70, 100, 85].map((w, i) => (
                        <span
                          key={i}
                          className="h-[3px] rounded-full"
                          style={{
                            width: `${w}%`,
                            background:
                              THEME_PREVIEW[p as "light" | "dark"].ink,
                            opacity: i === 0 ? 0.9 : 0.35,
                          }}
                        />
                      ))}
                    </span>
                  ))}
                </span>
                <span className="flex items-center gap-1.5 px-1 pb-0.5">
                  <Icon className="h-3.5 w-3.5" />
                  {t(`settings:theme.${v}`)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </SettingSection>

      <SettingSection title={t("settings:sections.ai")}>
        <div className="px-4 py-4 space-y-4">
          {/* Estado actual, bien visible: sin clave la app pierde su función
              principal (traducir al tocar) y el usuario debe saberlo aquí. */}
          {aiConfigured ? (
            <div className="flex items-center gap-2 rounded-md border border-success/40 px-3 py-2 text-xs font-medium text-success">
              <span className="h-2 w-2 rounded-full bg-success" />
              {t("settings:ai.activeBadge")}
            </div>
          ) : (
            <div className="rounded-md border border-warning/50 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-foreground">
              <p className="font-semibold">{t("settings:ai.missingTitle")}</p>
              <p className="mt-0.5">{t("settings:ai.missingBody")}</p>
            </div>
          )}

          <p className="text-xs leading-relaxed text-muted-foreground">
            {t("settings:ai.explanation")}
          </p>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Bot className="h-3.5 w-3.5 text-muted-foreground" />
              <p className="text-sm font-medium">{t("settings:ai.service")}</p>
            </div>
            <Select value={aiProvider} onValueChange={setAiProvider}>
              <SelectTrigger className="text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AI_PROVIDERS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.label}
                    {p.note && (
                      <span className="ml-1.5 text-xs text-muted-foreground">
                        — {p.note}
                      </span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
                <p className="text-sm font-medium">
                  {t("settings:ai.apiKeyLabel", { provider: selectedProvider.label })}
                </p>
              </div>
              <a
                href={selectedProvider.keyUrl}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 text-xs font-medium text-primary hover:underline"
              >
                {t("settings:ai.getKey")}
              </a>
            </div>
            <Input
              type="password"
              value={aiApiKey}
              onChange={(e) => setAiApiKey(e.target.value)}
              aria-label={t("settings:ai.apiKeyLabel", { provider: selectedProvider.label })}
              placeholder={selectedProvider.placeholder}
              className="text-sm"
            />
          </div>
        </div>
      </SettingSection>

      <div className="space-y-2 pt-1">
        <Button
          onClick={save}
          disabled={saving}
          className="w-full gap-2"
          size="lg"
        >
          <Save className="h-4 w-4" />
          {saving ? t("settings:saving") : t("settings:saveChanges")}
        </Button>
        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-md py-2.5 text-sm text-muted-foreground transition-colors hover:text-destructive"
        >
          <LogOut className="h-3.5 w-3.5" />
          {t("settings:signOut")}
        </button>
      </div>
    </div>
  );
}
