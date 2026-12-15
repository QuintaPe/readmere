interface SettingSectionProps {
  title: string;
  children: React.ReactNode;
}

/** Un capítulo de ajustes: título serif sobre filete y filas separadas. */
export default function SettingSection({
  title,
  children,
}: SettingSectionProps) {
  return (
    <section>
      <h2 className="border-b border-foreground/70 pb-2 font-display text-xl font-medium">
        {title}
      </h2>
      <div className="divide-y divide-border [&>div]:px-0">{children}</div>
    </section>
  );
}
