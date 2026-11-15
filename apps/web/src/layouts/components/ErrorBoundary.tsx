import { Link, useNavigate } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";

export function ErrorBoundary() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <BrandLogo size="sm" />
      <span aria-hidden className="asterism mt-12">
        ⁂
      </span>
      <p className="eyebrow mt-6">Error inesperado</p>
      <h1 className="mt-3 font-display text-4xl font-medium leading-tight">
        Algo salió mal
      </h1>
      <p className="mt-3 max-w-sm text-sm text-muted-foreground">
        Hemos perdido el hilo de la página. Vuelve a intentarlo o regresa al
        inicio; tu progreso de lectura está a salvo.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <button onClick={() => navigate(0)} className={buttonVariants()}>
          Reintentar
        </button>
        <Link
          to="/"
          viewTransition
          className={buttonVariants({ variant: "outline" })}
        >
          Inicio
        </Link>
      </div>
    </div>
  );
}
