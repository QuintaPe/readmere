// Traducción FUERA de React: para código que no es un componente ni un hook
// (lib/ai.functions.ts, mensajes de un toast dentro de un callback…).
//
// I18nProvider mantiene esta instantánea al día con el idioma activo; antes
// de montarse (o en tests) resuelve contra el idioma por defecto empaquetado.
// En componentes, usa siempre useTranslation: este atajo no re-renderiza nada
// al cambiar de idioma, solo sirve para textos que se generan en el momento.
import { DEFAULT_LANGUAGE, DEFAULT_NAMESPACE } from "./languages";
import { INITIAL_RESOURCES, type Bundle } from "./resources";
import { translate, type TOptions } from "./translate";

let language = DEFAULT_LANGUAGE;
let active: Bundle | undefined = INITIAL_RESOURCES[DEFAULT_LANGUAGE];
const fallback: Bundle = INITIAL_RESOURCES[DEFAULT_LANGUAGE];

/** Solo lo llama I18nProvider. */
export function setStaticI18n(lng: string, bundle: Bundle | undefined) {
  language = lng;
  active = bundle;
}

/** Traduce "ns:clave" con el idioma activo de la interfaz. */
export function tStatic(key: string, options?: TOptions): string {
  return translate(key, options, active, fallback, language, DEFAULT_NAMESPACE);
}
