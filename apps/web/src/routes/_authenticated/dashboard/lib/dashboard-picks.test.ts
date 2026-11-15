import { describe, it, expect } from "vitest";
import { pickWordOfDay, buildWeek, localDayKey } from "./dashboard-picks";
import type { Word } from "@/types";

const w = (id: string, o: Partial<Word> = {}): Word =>
  ({
    id,
    term: id,
    translation: "t-" + id,
    example: null,
    status: "learning",
    ...o,
  }) as Word;

describe("pickWordOfDay", () => {
  it("devuelve null sin palabras utilizables", () => {
    expect(pickWordOfDay([])).toBeNull();
    expect(pickWordOfDay([w("a", { status: "ignored" }), w("b", { translation: null })])).toBeNull();
  });

  it("es estable durante el día", () => {
    const words = ["a", "b", "c", "d", "e"].map((id) => w(id));
    const day = "2026-11-15";
    expect(pickWordOfDay(words, day)?.id).toBe(pickWordOfDay([...words].reverse(), day)?.id);
  });

  it("cambia a lo largo de los días", () => {
    const words = ["a", "b", "c", "d", "e", "f", "g"].map((id) => w(id));
    const picks = new Set(
      ["2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13", "2026-11-14"].map(
        (d) => pickWordOfDay(words, d)?.id,
      ),
    );
    expect(picks.size).toBeGreaterThan(1);
  });

  it("prefiere palabras en aprendizaje con frase de ejemplo", () => {
    const words = [
      w("known", { status: "known", example: "x" }),
      w("plain"),
      w("withEx", { example: "A sentence." }),
    ];
    for (const d of ["2026-01-01", "2026-05-05", "2026-11-15"]) {
      expect(pickWordOfDay(words, d)?.id).toBe("withEx");
    }
  });

  it("si todo está dominado, usa cualquiera no ignorada", () => {
    expect(pickWordOfDay([w("k", { status: "known" })], "2026-11-15")?.id).toBe("k");
  });
});

describe("buildWeek", () => {
  it("devuelve los 7 últimos días terminando hoy", () => {
    const now = new Date(2026, 10, 15, 10); // domingo 15 nov 2026
    const week = buildWeek([{ day: "2026-11-15", reviews: 3, wordsAdded: 2 }], now);
    expect(week).toHaveLength(7);
    expect(week[6]).toMatchObject({ date: "2026-11-15", letter: "D", total: 5, isToday: true });
    expect(week[0]).toMatchObject({ date: "2026-11-09", letter: "L", total: 0, isToday: false });
  });

  it("usa la fecha local, no UTC", () => {
    // 00:30 local: en UTC podría seguir siendo el día anterior
    const now = new Date(2026, 10, 15, 0, 30);
    expect(buildWeek([], now)[6].date).toBe(localDayKey(now));
  });
});
