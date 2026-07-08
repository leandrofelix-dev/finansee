import type { ReactNode } from "react";

type PageHeaderProps = {
  actions?: ReactNode;
  description?: string;
  eyebrow: string;
  title: string;
};

export function PageHeader({ actions, description, eyebrow, title }: PageHeaderProps) {
  return (
    <header className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.4fr)_auto] lg:items-start lg:gap-4">
      <div className="min-w-0">
        <div className="text-[0.7rem] font-bold uppercase tracking-[0.1em] text-muted-foreground sm:text-[0.76rem]">
          {eyebrow}
        </div>
        <h1 className="mt-1 text-[clamp(1.25rem,4vw,2rem)] font-extrabold leading-tight tracking-[-0.03em] text-foreground sm:mt-1.5">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:mt-3">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="min-w-0 justify-self-stretch lg:justify-self-end">{actions}</div> : null}
    </header>
  );
}
