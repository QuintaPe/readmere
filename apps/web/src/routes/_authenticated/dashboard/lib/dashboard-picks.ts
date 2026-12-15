import type { Word } from "@/types";

/** Hash estable y barato de una cadena (FNV-1a de 32 bits). */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Fecha local "AAAA-MM-DD" (no UTC: el día cambia a medianoche del usuario). */
export function localDayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/**
 * La palabra del día: la misma durante todo el día y distinta cada día.
 * Entre las que aún se están aprendiendo, prefiere las que tienen la frase
 * en la que se encontraron (es lo que la hace memorable). Si todas están
 * dominadas, vale cualquiera no ignorada.
 */
export function pickWordOfDay(words: Word[], day: string = localDayKey()): Word | null {
  const usable = words.filter((w) => w.status !== "ignored" && w.translation);
  if (usable.length === 0) return null;
  const learning = usable.filter((w) => w.status !== "known");
  const withExample = learning.filter((w) => w.example);
  const pool = withExample.length ? withExample : learning.length ? learning : usable;
  // Orden estable por id para que añadir palabras no reordene al azar
  const sorted = [...pool].sort((a, b) => a.id.localeCompare(b.id));
  return sorted[hash(day) % sorted.length];
}

export interface WeekDay {
  /** "AAAA-MM-DD" */
  date: string;
  /** Letra del día: L M X J V S D */
  letter: string;
  total: number;
  isToday: boolean;
}

const LETTERS = ["D", "L", "M", "X", "J", "V", "S"];

/**
 * Los 7 últimos días (de hace 6 días a hoy) con la actividad de cada uno.
 * `sessions.day` viene del servidor como "AAAA-MM-DD".
 */
export function buildWeek(
  sessions: Array<{ day: string; reviews: number; wordsAdded: number }>,
  now: Date = new Date(),
): WeekDay[] {
  const days: WeekDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const date = localDayKey(d);
    const s = sessions.find((x) => x.day === date);
    days.push({
      date,
      letter: LETTERS[d.getDay()],
      total: (s?.reviews ?? 0) + (s?.wordsAdded ?? 0),
      isToday: i === 0,
    });
  }
  return days;
}
