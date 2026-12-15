// Colores del lomo de los mazos: tintas de encuadernación apagadas, a juego
// con la paleta de papel (antes eran los verdes/rosas saturados de Tailwind).
// Hex de 6 dígitos porque se guardan tal cual en la base de datos; los
// mazos existentes conservan el color que ya tenían.
export const COLORS = [
// `key` → study:newDeck.colors.<key>
  { hex: "#3d5a99", key: "ink" },
  { hex: "#4f7a55", key: "moss" },
  { hex: "#8a3b3b", key: "burgundy" },
  { hex: "#a8792b", key: "ochre" },
  { hex: "#6e4a7a", key: "plum" },
  { hex: "#4a5a66", key: "slate" },
] as const;
