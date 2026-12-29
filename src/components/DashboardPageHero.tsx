import type { ReactNode } from 'react';

type DashboardPageHeroProps = {
  title: string;
  subtitle: string;
  actions?: ReactNode;
  className?: string;
};

export default function DashboardPageHero({
  title,
  subtitle,
  actions,
  className = '',
}: DashboardPageHeroProps) {
  return (
    <section
      className={`relative z-10 min-w-0 rounded-2xl border border-slate-200/90 bg-white px-4 py-4 sm:px-6 sm:py-5 lg:px-7 shadow-surface ${className}`}
      aria-label={title}
    >
      <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 max-w-3xl text-start">
          <h1 className="font-display text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-slate-900 break-words">
            {title}
          </h1>
          <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-500">{subtitle}</p>
        </div>
        {actions && (
          <div className="dashboard-hero-actions flex flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto shrink-0">
            {actions}
          </div>
        )}
      </div>
    </section>
  );
}
