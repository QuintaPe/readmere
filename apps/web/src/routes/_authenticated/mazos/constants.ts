// Colores del lomo de los mazos: tintas de encuadernación apagadas, a juego
// con la paleta de papel (antes eran los verdes/rosas saturados de Tailwind).
// Hex de 6 dígitos porque se guardan tal cual en la base de datos; los
// mazos existentes conservan el color que ya tenían.
export const COLORS = [
  { hex: "#3d5a99", name: "Azul tinta" },
  { hex: "#4f7a55", name: "Musgo" },
  { hex: "#8a3b3b", name: "Burdeos" },
  { hex: "#a8792b", name: "Ocre" },
  { hex: "#6e4a7a", name: "Ciruela" },
  { hex: "#4a5a66", name: "Pizarra" },
] as const;
