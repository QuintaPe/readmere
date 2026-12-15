import { describe, it, expect } from "vitest";
import { isForeignPosition, spineStep } from "./position-sync";

const CH6 = "epubcfi(/6/24!/4/170/1:100)";
const CH85_A = "epubcfi(/6/264!/4/4/2/1:0)";
const CH85_B = "epubcfi(/6/264!/4/4/2/1:74)";
const CH86 = "epubcfi(/6/266!/4/4/2/1:0)";

const check = (
  remoteCfi: string | null,
  ownCfis: string[],
  localCfi: string,
  remoteProgress = 0.5,
  localProgress = 0.5,
) =>
  isForeignPosition({
    remoteCfi,
    remoteProgress,
    ownCfis: new Set(ownCfis),
    localCfi,
    localProgress,
  });

describe("spineStep", () => {
  it("extrae el documento del spine", () => {
    expect(spineStep(CH85_A)).toBe("/6/264");
    expect(spineStep("no-es-un-cfi")).toBeNull();
  });
});

describe("isForeignPosition", () => {
  it("no hay conflicto si el servidor no tiene posición", () => {
    expect(check(null, [], CH6)).toBe(false);
    expect(check("", [CH6], CH6)).toBe(false);
  });

  it("no hay conflicto si el servidor tiene la posición cargada al abrir", () => {
    expect(check(CH6, [CH6], CH86, 0.03, 0.93)).toBe(false);
  });

  it("no hay conflicto si el servidor tiene la misma posición que el lector", () => {
    expect(check(CH86, [CH6], CH86)).toBe(false);
  });

  it("un guardado propio anterior (aún en vuelo) no cuenta como otra sesión", () => {
    expect(check(CH85_A, [CH6, CH85_A], CH86, 0.92, 0.93)).toBe(false);
  });

  it("otra sesión en la misma página no interrumpe", () => {
    // Mismo capítulo, unos caracteres de diferencia, mismo progreso
    expect(check(CH85_B, [CH85_A], CH85_A, 0.9212, 0.9212)).toBe(false);
  });

  it("detecta que otro dispositivo avanzó de capítulo", () => {
    expect(check(CH86, [CH85_A], CH85_A, 0.93, 0.92)).toBe(true);
  });

  it("detecta un avance grande dentro del mismo capítulo", () => {
    expect(check(CH85_B, [CH85_A], CH85_A, 0.95, 0.92)).toBe(true);
  });

  it("detecta un retroceso escrito por otra sesión", () => {
    expect(check(CH6, [CH85_A, CH86], CH86, 0.03, 0.93)).toBe(true);
  });
});
