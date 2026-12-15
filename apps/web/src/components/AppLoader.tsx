import { BrandMark } from "@/components/BrandMark";
import { useTranslation } from "@/i18n";

/** Pantalla de carga de las guardas de ruta: la marca, respirando. */
export function AppLoader({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background"
    >
      <span className="grid h-11 w-11 animate-pulse place-items-center rounded-lg bg-primary text-primary-foreground">
        <BrandMark className="h-6 w-6" />
      </span>
      <span className="eyebrow">{label ?? t("states.loading")}</span>
    </div>
  );
}
