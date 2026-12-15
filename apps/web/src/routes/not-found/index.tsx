import { Link } from "react-router-dom";
import { useTranslation } from "@/i18n";
import { buttonVariants } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";

export default function NotFoundRoute() {
  const { t } = useTranslation(["errors", "common"]);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <BrandLogo size="sm" to="/" />
      {/* El 404 como número de página que falta en el libro */}
      <p className="mt-14 font-display text-[7rem] font-medium leading-none text-primary/80 figures sm:text-[9rem]">
        404
      </p>
      <p className="eyebrow mt-4">{t("errors:notFoundEyebrow")}</p>
      <h1 className="mt-3 font-display text-3xl font-medium leading-tight">
        {t("errors:notFoundTitle")}
      </h1>
      <p className="mt-3 max-w-sm text-sm text-muted-foreground">
        {t("errors:notFoundBody")}
      </p>
      <Link
        to="/"
        viewTransition
        className={buttonVariants({ className: "mt-8" })}
      >
        {t("common:actions.goHome")}
      </Link>
    </div>
  );
}
