import { Moon, Sun, Monitor } from "lucide-react";

// `label` es solo el respaldo: en pantalla se muestra el nombre en el idioma
// de la interfaz (lib/language-name.ts).
export const LANGS = [
  { v: "es", label: "Español", flag: "🇪🇸" },
  { v: "en", label: "Inglés", flag: "🇬🇧" },
  { v: "fr", label: "Francés", flag: "🇫🇷" },
  { v: "de", label: "Alemán", flag: "🇩🇪" },
  { v: "it", label: "Italiano", flag: "🇮🇹" },
  { v: "pt", label: "Portugués", flag: "🇵🇹" },
  { v: "ja", label: "Japonés", flag: "🇯🇵" },
  { v: "zh", label: "Chino", flag: "🇨🇳" },
  { v: "ko", label: "Coreano", flag: "🇰🇷" },
  { v: "ru", label: "Ruso", flag: "🇷🇺" },
  { v: "ar", label: "Árabe", flag: "🇸🇦" },
] as const;

// Etiqueta: settings:theme.<v>
export const THEMES = [
  { v: "dark", icon: Moon },
  { v: "light", icon: Sun },
  { v: "system", icon: Monitor },
] as const;
