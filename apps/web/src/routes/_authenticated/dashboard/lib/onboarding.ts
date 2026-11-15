// Estado de la guía de primeros pasos (en este navegador).
export const GUIDE_LANG_KEY = "onboarding:lang-chosen";
export const GUIDE_DISMISSED_KEY = "onboarding:dismissed";

export const readFlag = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};

export const writeFlag = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch { /* noop */ }
};

/** ¿Hay que mostrar la guía? Solo a quien aún no tiene ninguna palabra. */
export function shouldShowGuide(wordCount: number) {
  return wordCount === 0 && readFlag(GUIDE_DISMISSED_KEY) !== "1";
}
