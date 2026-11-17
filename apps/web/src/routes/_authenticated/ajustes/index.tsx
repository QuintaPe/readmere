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
import { Save, LogOut, KeyRound, Bot, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { AI_PROVIDERS } from "@/lib/ai.functions";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LANGS, THEMES } from "./constants";
import { languageName } from "@/lib/language-name";
import SettingRow from "./components/SettingRow";
import SettingSection from "./components/SettingSection";
import { useSettingsForm } from "./hooks/useSettingsForm";

// Papel y tinta de cada tema para las miniaturas del selector. Valores fijos
// a propósito: la miniatura enseña el OTRO tema, no puede leer los tokens
// del tema activo.
const THEME_PREVIEW = {
  light: { bg: "oklch(0.972 0.012 85)", ink: "oklch(0.22 0.014 60)" },
  dark: { bg: "oklch(0.155 0.006 70)", ink: "oklch(0.93 0.012 85)" },
} as const;

export default function SettingsPage() {
  const { t, i18n } = useTranslation(["settings", "common", "nav"]);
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
    dirty,
    discard,
    exporting,
    exportData,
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
    <div className="page page-narrow space-y-10">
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
              className="text-sm"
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
            <LanguageSwitcher className="text-sm" />
          </SettingRow>
          <SettingRow label={t("settings:nativeLanguage")}>
            <Select value={nativeLang} onValueChange={setNativeLang}>
              <SelectTrigger className="text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGS.map((l) => (
                  <SelectItem key={l.v} value={l.v}>
                    {l.flag} {languageName(l.v, i18n.language, l.label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingRow>
          <SettingRow label={t("settings:targetLanguage")}>
            <Select value={targetLang} onValueChange={setTargetLang}>
              <SelectTrigger className="text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGS.map((l) => (
                  <SelectItem key={l.v} value={l.v}>
                    {l.flag} {languageName(l.v, i18n.language, l.label)}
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
              <p className="text-right text-xs font-semibold text-foreground figures">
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
              <p className="text-right text-xs font-semibold text-foreground figures">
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
                        — {t(`settings:ai.notes.${p.note}`)}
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

      <SettingSection title={t("settings:sections.data")}>
        <div className="px-4">
          <SettingRow
            label={t("settings:export.title")}
            hint={t("settings:export.hint")}
          >
            <Button
              variant="outline"
              className="w-full gap-2"
              onClick={exportData}
              disabled={exporting}
            >
              <Download className="h-4 w-4" />
              {exporting ? t("settings:export.working") : t("settings:export.button")}
            </Button>
          </SettingRow>
        </div>
      </SettingSection>

      <button
        onClick={logout}
        className="flex w-full items-center justify-center gap-2 rounded-md py-2.5 text-sm text-muted-foreground transition-colors hover:text-destructive"
      >
        <LogOut className="h-3.5 w-3.5" />
        {t("settings:signOut")}
      </button>

      {/* Barra de cambios: aparece solo con algo que guardar y se queda a
          la vista (por encima de la barra inferior en el móvil). */}
      <div
        aria-hidden={!dirty}
        className={cn(
          "sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 transition-[opacity,translate] duration-250 lg:bottom-6",
          dirty
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-4 opacity-0",
        )}
      >
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg border border-border bg-popover py-2.5 pl-4 pr-2.5 shadow-[0_16px_40px_-18px_rgb(0_0_0/0.45)]"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-highlight" aria-hidden />
          <p className="min-w-0 flex-1 truncate text-sm">{t("settings:dirty")}</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={discard}
            disabled={saving}
            tabIndex={dirty ? 0 : -1}
          >
            {t("settings:discard")}
          </Button>
          <Button
            size="sm"
            onClick={save}
            disabled={saving || !dirty}
            className="gap-2"
            tabIndex={dirty ? 0 : -1}
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? t("settings:saving") : t("settings:saveChanges")}
          </Button>
        </div>
      </div>
    </div>
  );
}
