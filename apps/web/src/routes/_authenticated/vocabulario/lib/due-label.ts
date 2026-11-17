const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Cuándo toca repasar una palabra, en corto y en el idioma de la interfaz:
 *  "Hoy", "Mañana", "3 d", "12 dic" (en: "Today", "Tomorrow", "3 d", "Dec 12"). */
export function srsDueLabel(
  due: string,
  now: Date = new Date(),
  language = "es",
): { label: string; urgent: boolean } {
  const d = new Date(due);
  const diff = Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diff <= 1) {
    const rtf = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
    return {
      label: capitalize(rtf.format(Math.max(0, diff), "day")),
      urgent: diff <= 0,
    };
  }
  if (diff < 7) return { label: `${diff} d`, urgent: false };
  return {
    label: d.toLocaleDateString(language, { day: "numeric", month: "short" }),
    urgent: false,
  };
}
