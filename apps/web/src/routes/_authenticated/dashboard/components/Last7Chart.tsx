import { BarSeries, type BarDatum } from "@/components/BarSeries";

interface Last7ChartProps {
  data: Array<{ day: string; reviews: number; wordsAdded: number }>;
  loading?: boolean;
}

const DAY_LABELS = ["D", "L", "M", "X", "J", "V", "S"];

// Snapshot de los últimos 7 días anclado a "ahora". Fuera del componente:
// leer el reloj durante el render viola las reglas de pureza de React.
function buildLast7Days(data: Last7ChartProps["data"]): BarDatum[] {
  const days: BarDatum[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const dateStr = d.toISOString().slice(0, 10);
    const s = data.find((x) => x.day === dateStr);
    const reviews = s?.reviews ?? 0;
    const added = s?.wordsAdded ?? 0;
    days.push({
      key: dateStr,
      label: DAY_LABELS[d.getDay()],
      value: reviews + added,
      tooltip: `${reviews} repasos · ${added} palabras nuevas`,
      // El bucle va de hace 6 días a hoy: la última entrada ES hoy.
      emphasis: i === 0,
    });
  }
  return days;
}

export default function Last7Chart({ data, loading }: Last7ChartProps) {
  return (
    <BarSeries
      data={buildLast7Days(data)}
      // Mientras carga no decimos "sin actividad": aún no lo sabemos.
      emptyLabel={loading ? "" : "Sin actividad esta semana: abre un libro o repasa"}
    />
  );
}
