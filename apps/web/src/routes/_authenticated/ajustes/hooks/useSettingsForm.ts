import { useEffect, useState } from "react";
import { listWords } from "@/modules/words";
import { listBooks } from "@/modules/books";
import { listDecks, listDeckWords } from "@/modules/decks";
import { downloadBlob } from "@/lib/csv";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "@/i18n";
import { useAuth } from "@/auth/auth-context";
import { clearSession } from "@/auth/auth-storage";
import { getProfile, updateProfile } from "@/modules/profiles";
import { AI_PROVIDERS } from "@/lib/ai.functions";
import { applyTheme, getStoredTheme, type ThemeChoice } from "@/lib/theme";
import { toast } from "sonner";

// Lee la configuración de IA guardada, migrando desde el formato antiguo de
// dos claves (groq_api_key / gemini_api_key) si aún no se ha re-guardado.
function initialAiConfig(): { provider: string; key: string } {
  const provider = localStorage.getItem("ai_provider");
  const key = localStorage.getItem("ai_api_key");
  if (provider && key && AI_PROVIDERS.some((p) => p.id === provider))
    return { provider, key };
  const groq = localStorage.getItem("groq_api_key");
  if (groq) return { provider: "groq", key: groq };
  const gemini = localStorage.getItem("gemini_api_key");
  if (gemini) return { provider: "gemini", key: gemini };
  return { provider: "groq", key: "" };
}

/** Lo que se guarda con "Guardar cambios": sirve para saber si hay cambios. */
interface Snapshot {
  displayName: string;
  nativeLang: string;
  targetLang: string;
  dailyGoal: number;
  newCardsPerDay: number;
  theme: ThemeChoice;
  aiProvider: string;
  aiApiKey: string;
}

export function useSettingsForm() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation("settings");

  const [displayName, setDisplayName] = useState("");
  const [nativeLang, setNativeLang] = useState("es");
  const [targetLang, setTargetLang] = useState("en");
  const [dailyGoal, setDailyGoal] = useState(20);
  const [newCardsPerDay, setNewCardsPerDay] = useState(10);
  // El tema arranca de la preferencia local ya aplicada (fuente de verdad para
  // el cambio instantáneo); el perfil solo lo sincroniza entre dispositivos.
  const [theme, setTheme] = useState<ThemeChoice>(() => getStoredTheme());

  // Aplica el tema al instante (sin recargar) y actualiza el estado del selector.
  function changeTheme(next: ThemeChoice) {
    setTheme(next);
    applyTheme(next);
  }
  const [aiProvider, setAiProvider] = useState(() => initialAiConfig().provider);
  const [aiApiKey, setAiApiKey] = useState(() => initialAiConfig().key);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const current: Snapshot = {
    displayName,
    nativeLang,
    targetLang,
    dailyGoal,
    newCardsPerDay,
    theme,
    aiProvider,
    aiApiKey,
  };
  // Valores guardados: los del arranque, luego los del perfil y, tras
  // guardar, los recién guardados.
  const [baseline, setBaseline] = useState<Snapshot>(() => ({
    displayName: "",
    nativeLang: "es",
    targetLang: "en",
    dailyGoal: 20,
    newCardsPerDay: 10,
    theme: getStoredTheme(),
    ...(({ provider, key }) => ({ aiProvider: provider, aiApiKey: key }))(
      initialAiConfig(),
    ),
  }));
  const dirty = (Object.keys(current) as (keyof Snapshot)[]).some(
    (k) => current[k] !== baseline[k],
  );

  // Salir de la página (cerrar pestaña, recargar) con cambios: el navegador
  // pregunta antes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function discard() {
    setDisplayName(baseline.displayName);
    setNativeLang(baseline.nativeLang);
    setTargetLang(baseline.targetLang);
    setDailyGoal(baseline.dailyGoal);
    setNewCardsPerDay(baseline.newCardsPerDay);
    changeTheme(baseline.theme);
    setAiProvider(baseline.aiProvider);
    setAiApiKey(baseline.aiApiKey);
  }

  /** Descarga todo lo del usuario (sin los EPUB) en un JSON. */
  async function exportData() {
    setExporting(true);
    try {
      const [profile, words, books, decks] = await Promise.all([
        getProfile(),
        listWords(),
        listBooks(),
        listDecks(),
      ]);
      const deckWords = await Promise.all(
        decks.map(async (d) => ({
          ...d,
          wordIds: (await listDeckWords(d.id)).map((r) => r.word?.id).filter(Boolean),
        })),
      );
      const data = {
        exportedAt: new Date().toISOString(),
        app: "Readmere",
        account: { email: user.email },
        profile,
        words,
        books,
        decks: deckWords,
      };
      const day = new Date().toISOString().slice(0, 10);
      downloadBlob(
        `readmere-${day}.json`,
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      toast.success(t("export.done"));
    } catch {
      toast.error(t("export.failed"));
    } finally {
      setExporting(false);
    }
  }

  useEffect(() => {
    getProfile().then((profile) => {
      if (!profile) return;
      setDisplayName(profile.displayName ?? "");
      setNativeLang(profile.nativeLanguage ?? "es");
      setTargetLang(profile.targetLanguage ?? "en");
      setDailyGoal(profile.dailyGoal ?? 20);
      setNewCardsPerDay(profile.newCardsPerDay ?? 10);
      // Sincroniza el tema guardado en el perfil (útil al abrir en otro
      // dispositivo); aplica al instante para reflejarlo sin recargar.
      if (profile.theme) {
        setTheme(profile.theme as ThemeChoice);
        applyTheme(profile.theme as ThemeChoice);
      }
      setBaseline((b) => ({
        ...b,
        displayName: profile.displayName ?? "",
        nativeLang: profile.nativeLanguage ?? "es",
        targetLang: profile.targetLanguage ?? "en",
        dailyGoal: profile.dailyGoal ?? 20,
        newCardsPerDay: profile.newCardsPerDay ?? 10,
        theme: (profile.theme as ThemeChoice) || b.theme,
      }));
    }).catch(() => {});
  }, [user.id]);

  async function save() {
    setSaving(true);
    try {
      await updateProfile({
        displayName: displayName.trim() || null,
        nativeLanguage: nativeLang,
        targetLanguage: targetLang,
        dailyGoal,
        newCardsPerDay,
        theme,
      });
      localStorage.setItem("ai_provider", aiProvider);
      localStorage.setItem("ai_api_key", aiApiKey.trim());
      // Claves del formato antiguo: ya migradas al par provider+key.
      localStorage.removeItem("groq_api_key");
      localStorage.removeItem("gemini_api_key");
      setBaseline({ ...current, aiApiKey: aiApiKey.trim() });
      setAiApiKey(aiApiKey.trim());
      toast.success(t("saved"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("saveError"));
    } finally {
      setSaving(false);
    }
  }

  function logout() {
    clearSession();
    navigate("/auth");
  }

  const initials = user?.email
    ? user.email.split("@")[0].slice(0, 2).toUpperCase()
    : "U";

  return {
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
    setTheme: changeTheme,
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
  };
}
