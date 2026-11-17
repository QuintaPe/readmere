import { Link, useNavigate } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { useTranslation } from "@/i18n";

export function ErrorBoundary() {
  const navigate = useNavigate();
  const { t } = useTranslation(["errors", "common"]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <BrandLogo size="sm" />
      <span aria-hidden className="asterism mt-12">
        ⁂
      </span>
      <p className="eyebrow mt-6">{t("boundary.eyebrow")}</p>
      <h1 className="mt-3 font-display text-4xl font-medium leading-tight">
        {t("boundary.title")}
      </h1>
      <p className="mt-3 max-w-sm text-sm text-muted-foreground">
        {t("boundary.body")}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <button onClick={() => navigate(0)} className={buttonVariants()}>
          {t("common:actions.retry")}
        </button>
        <Link
          to="/"
          viewTransition
          className={buttonVariants({ variant: "outline" })}
        >
          {t("common:actions.goHome")}
        </Link>
      </div>
    </div>
  );
}
