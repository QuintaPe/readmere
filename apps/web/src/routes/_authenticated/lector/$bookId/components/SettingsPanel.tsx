import {
  Sun,
  Moon,
  AlignLeft,
  AlignCenter,
  AlignJustify,
  AlignRight,
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import {
  FONT_MAP,
  THEMES,
  defaultSettings,
  saveSettings,
} from "../lib/reader-theme";
import type {
  ReaderSettings,
  ReaderTheme,
  FontFamily,
  TextAlign,
  ReaderThemeColors,
} from "@/types/reader";
import ReaderPanel from "./ReaderPanel";
import { useTranslation } from "@/i18n";

interface SettingsPanelProps {
  theme: ReaderThemeColors;
  settings: ReaderSettings;
  onUpdate: (patch: Partial<ReaderSettings>) => void;
  onClose: () => void;
  onApply: (s: ReaderSettings) => void;
  onSetSettings: (s: ReaderSettings) => void;
}

export default function SettingsPanel({
  theme: t,
  settings,
  onUpdate,
  onClose,
  onApply,
  onSetSettings,
}: SettingsPanelProps) {
  const { t: tr } = useTranslation("reader");
  return (
    <ReaderPanel
      theme={t}
      title={tr("settings")}
      onClose={onClose}
    >
      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        {/* Theme */}
        <div>
          <p
            className="mb-2.5 text-micro font-semibold uppercase tracking-[0.16em] opacity-70"
            style={{ color: t.text }}
          >
            {tr("prefs.theme")}
          </p>
          <div className="flex gap-2">
            {(["dark", "light", "sepia"] as ReaderTheme[]).map((th) => (
              <button
                key={th}
                onClick={() => onUpdate({ theme: th })}
                className="flex-1 rounded-md border py-2.5 text-xs font-medium transition-colors"
                style={{
                  fontFamily: FONT_MAP["sans"],
                  background: THEMES[th].bg,
                  color: THEMES[th].text,
                  borderColor:
                    settings.theme === th ? t.link : `${t.text}2e`,
                  borderWidth: settings.theme === th ? 2 : 1,
                }}
              >
                {th === "dark" ? (
                  <Moon className="mx-auto h-4 w-4" />
                ) : th === "light" ? (
                  <Sun className="mx-auto h-4 w-4" />
                ) : (
                  <span className="text-base">Aa</span>
                )}
                <div className="mt-1">
                  {tr(`prefs.themes.${th}`)}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Font size */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p
              className="text-micro font-semibold uppercase tracking-[0.16em] opacity-70"
              style={{ color: t.text }}
            >
              {tr("prefs.size")}
            </p>
            <span className="text-xs tabular-nums" style={{ color: t.link }}>
              {settings.fontSize} %
            </span>
          </div>
          <Slider
            min={70}
            max={200}
            step={5}
            value={[settings.fontSize]}
            onValueChange={([v]) => onUpdate({ fontSize: v })}
          />
          <div
            className="flex justify-between mt-1 text-micro opacity-60"
            style={{ color: t.text }}
          >
            <span>A</span>
            <span style={{ fontSize: "1.2em" }}>A</span>
          </div>
        </div>

        {/* Font family */}
        <div>
          <p
            className="mb-2.5 text-micro font-semibold uppercase tracking-[0.16em] opacity-70"
            style={{ color: t.text }}
          >
            {tr("prefs.font")}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "sans" as FontFamily, label: "Sans" },
              { id: "serif" as FontFamily, label: "Serif" },
              { id: "mono" as FontFamily, label: "Mono" },
            ].map(({ id, label }) => (
              <button
                key={id}
                onClick={() => onUpdate({ fontFamily: id })}
                className="rounded-md border px-1 py-2 text-center transition-colors"
                style={{
                  fontFamily: FONT_MAP[id],
                  background:
                    settings.fontFamily === id ? `${t.link}22` : "transparent",
                  color: t.text,
                  borderColor:
                    settings.fontFamily === id
                      ? t.link
                      : `${t.text}2e`,
                  borderWidth: settings.fontFamily === id ? 2 : 1,
                }}
              >
                <div className="text-base">Aa</div>
                <div className="text-micro mt-0.5 opacity-70">{label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Line height */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p
              className="text-micro font-semibold uppercase tracking-[0.16em] opacity-70"
              style={{ color: t.text }}
            >
              {tr("prefs.lineHeight")}
            </p>
            <span className="text-xs tabular-nums" style={{ color: t.link }}>
              {settings.lineHeight.toFixed(1)}
            </span>
          </div>
          <Slider
            min={1.2}
            max={2.8}
            step={0.1}
            value={[settings.lineHeight]}
            onValueChange={([v]) => onUpdate({ lineHeight: v })}
          />
          <div
            className="flex justify-between mt-1 text-micro opacity-60"
            style={{ color: t.text }}
          >
            <span>{tr("prefs.compact")}</span>
            <span>{tr("prefs.spacious")}</span>
          </div>
        </div>

        {/* Alignment */}
        <div>
          <p
            className="mb-2.5 text-micro font-semibold uppercase tracking-[0.16em] opacity-70"
            style={{ color: t.text }}
          >
            {tr("prefs.align")}
          </p>
          <div className="flex gap-2">
            {[
              { id: "left" as TextAlign, icon: AlignLeft },
              {
                id: "justify" as TextAlign,
                icon: AlignJustify,
              },
              { id: "center" as TextAlign, icon: AlignCenter },
              { id: "right" as TextAlign, icon: AlignRight },
            ].map(({ id, icon: Icon }) => {
              const label = tr(`prefs.aligns.${id}`);
              return (
                <button
                  key={id}
                  onClick={() => onUpdate({ textAlign: id })}
                  className="flex-1 rounded-lg py-2 flex flex-col items-center gap-1 border transition-all"
                  style={{
                    background:
                    settings.textAlign === id ? `${t.link}22` : "transparent",
                    color: settings.textAlign === id ? t.link : t.text,
                    borderColor:
                    settings.textAlign === id
                      ? t.link
                      : `${t.text}2e`,
                    borderWidth: settings.textAlign === id ? 2 : 1,
                  }}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-micro">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Margins */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p
              className="text-micro font-semibold uppercase tracking-[0.16em] opacity-70"
              style={{ color: t.text }}
            >
              {tr("prefs.margins")}
            </p>
            <span className="text-xs tabular-nums" style={{ color: t.link }}>
              {settings.marginH} %
            </span>
          </div>
          <Slider
            min={0}
            max={20}
            step={1}
            value={[settings.marginH]}
            onValueChange={([v]) => onUpdate({ marginH: v })}
          />
          <div
            className="flex justify-between mt-1 text-micro opacity-60"
            style={{ color: t.text }}
          >
            <span>{tr("prefs.noMargin")}</span>
            <span>{tr("prefs.wide")}</span>
          </div>
        </div>

        {/* Reset */}
        <button
          onClick={() => {
            const d = defaultSettings();
            saveSettings(d);
            onSetSettings(d);
            onApply(d);
          }}
          className="w-full text-xs py-2 rounded-lg border"
          style={{
            color: t.text,
            borderColor: `${t.text}2e`,
            opacity: 0.6,
          }}
        >
          {tr("prefs.reset")}
        </button>
      </div>
    </ReaderPanel>
  );
}
