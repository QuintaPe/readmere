/** "/6/264" de un CFI: identifica el documento (capítulo) del spine. */
export function spineStep(cfi: string): string | null {
  return /^epubcfi\((\/\d+\/\d+)!/.exec(cfi)?.[1] ?? null;
}

// Diferencia de progreso (sobre 1) por debajo de la cual dos posiciones del
// mismo capítulo se consideran "la misma página": no merece un aviso.
const SAME_PLACE = 0.005;

interface PositionCheck {
  /** Posición que tiene ahora el servidor. */
  remoteCfi: string | null | undefined;
  remoteProgress: number;
  /** Posiciones que esta sesión cargó al abrir o intentó guardar. Es un
   * conjunto (no "la última") para no confundir con otra sesión un guardado
   * propio que aún estaba en vuelo. */
  ownCfis: ReadonlySet<string>;
  /** Dónde está ahora este lector. */
  localCfi: string;
  localProgress: number;
}

/**
 * ¿La posición del servidor la escribió OTRA sesión y está en otro sitio?
 *
 * Se compara la posición y no la hora: cada dispositivo pone la hora con su
 * propio reloj y pueden ir desfasados. Si la otra sesión está en la misma
 * página (mismo capítulo y casi el mismo progreso) no es un conflicto que
 * merezca interrumpir la lectura.
 */
export function isForeignPosition({
  remoteCfi,
  remoteProgress,
  ownCfis,
  localCfi,
  localProgress,
}: PositionCheck): boolean {
  if (!remoteCfi) return false;
  if (remoteCfi === localCfi) return false;
  if (ownCfis.has(remoteCfi)) return false;
  const samePlace =
    spineStep(remoteCfi) !== null &&
    spineStep(remoteCfi) === spineStep(localCfi) &&
    Math.abs(remoteProgress - localProgress) < SAME_PLACE;
  return !samePlace;
}
