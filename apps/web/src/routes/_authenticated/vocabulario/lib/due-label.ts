/** Cuándo toca repasar una palabra, en corto: "Hoy", "Mañana", "3 d", "12 dic". */
export function srsDueLabel(
  due: string,
  now: Date = new Date(),
): { label: string; urgent: boolean } {
  const d = new Date(due);
  const diff = Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diff <= 0) return { label: "Hoy", urgent: true };
  if (diff === 1) return { label: "Mañana", urgent: false };
  if (diff < 7) return { label: `${diff} d`, urgent: false };
  return {
    label: d.toLocaleDateString("es", { day: "numeric", month: "short" }),
    urgent: false,
  };
}
