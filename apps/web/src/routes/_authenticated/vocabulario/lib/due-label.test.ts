import { describe, it, expect } from "vitest";
import { srsDueLabel } from "./due-label";

const now = new Date(2026, 10, 15, 12);
const inDays = (n: number) => new Date(now.getTime() + n * 86400000).toISOString();

describe("srsDueLabel", () => {
  it("vencidas y de hoy son urgentes", () => {
    expect(srsDueLabel(inDays(-3), now)).toEqual({ label: "Hoy", urgent: true });
    expect(srsDueLabel(inDays(0), now)).toEqual({ label: "Hoy", urgent: true });
  });

  it("mañana y los próximos días", () => {
    expect(srsDueLabel(inDays(1), now)).toEqual({ label: "Mañana", urgent: false });
    expect(srsDueLabel(inDays(4), now)).toEqual({ label: "4 d", urgent: false });
  });

  it("más allá de una semana, la fecha corta", () => {
    const r = srsDueLabel(inDays(20), now);
    expect(r.urgent).toBe(false);
    expect(r.label).toMatch(/dic/);
  });
});
