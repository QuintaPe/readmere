/**
 * Nombre de un idioma escrito en el idioma de la interfaz, con mayúscula
 * inicial: languageName("en", "es") → "Inglés"; languageName("en", "en") →
 * "English". Usa Intl.DisplayNames (nativo); si falla, devuelve `fallback`.
 */
export function languageName(
  code: string,
  uiLanguage: string,
  fallback: string = code,
): string {
  try {
    const n = new Intl.DisplayNames([uiLanguage], { type: "language" }).of(code);
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : fallback;
  } catch {
    return fallback;
  }
}
