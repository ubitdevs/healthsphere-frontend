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
      className={`relative z-10 min-w-0 rounded-2xl border border-slate-200/90 bg-white px-6 py-5 sm:px-7 shadow-surface ${className}`}
      aria-label={title}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 max-w-3xl text-start">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">{subtitle}</p>
        </div>
        {actions && (
          <div className="dashboard-hero-actions flex flex-wrap items-center gap-2.5 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </section>
  );
}
