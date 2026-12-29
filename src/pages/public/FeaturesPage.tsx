import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Database, Brain, Scan, Cloud, Activity, Shield,
  ArrowRight, ChevronDown, CheckCircle, Layers,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const features = [
  { icon: Database, tag: 'Interoperability' },
  { icon: Brain, tag: 'Clinical Intelligence' },
  { icon: Scan, tag: 'Document OCR' },
  { icon: Cloud, tag: 'Zero-Trust Security' },
  { icon: Activity, tag: 'Biomarker Trends' },
  { icon: Shield, tag: 'Patient Consent' },
];

export default function FeaturesPage() {
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState<number | null>(0);
  const { t } = useTranslation();
  const ActiveIcon = features[selected].icon;

  return (
    <div className="pt-16">
      <section className="relative overflow-hidden border-b border-slate-200/75 bg-luminous-mesh py-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-clinical-dots opacity-50" />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="eyebrow-pill mb-5">
            <span className="w-2 h-2 rounded-full bg-teal-500" />
            {t('publicPages.features.eyebrow')}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-slate-900 mb-5">
            {t('publicPages.features.title')}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            {t('publicPages.features.description')}
          </p>
        </div>
      </section>

      <section className="py-16 bg-[#f4f7fa]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Desktop Luminous Interactive Explorer */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-2.5">
              {features.map((item, i) => {
                const Icon = item.icon;
                const active = selected === i;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelected(i)}
                    className={`w-full text-start p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                      active
                        ? 'bg-white border-teal-500/45 shadow-glow-teal ring-1 ring-teal-500/15'
                        : 'bg-white/75 border-slate-200/80 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        active ? 'bg-[#0f766e] text-white shadow-sm' : 'bg-teal-50 text-teal-700'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700 mb-0.5">
                        {item.tag}
                      </div>
                      <h2 className="font-display font-bold text-slate-900 text-sm">
                        {t(`coverage.features.${i}.title`)}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {t(`coverage.features.${i}.short`)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 sticky top-24">
              <div className="rounded-3xl border border-teal-500/20 bg-white p-8 shadow-elevated space-y-6 relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-slate-50/70"
                />
                <div className="relative space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="eyebrow-pill">
                      <Layers className="w-3.5 h-3.5 text-teal-600" /> {features[selected].tag}
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-400">Module 0{selected + 1} / 06</span>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#0f766e] flex items-center justify-center shrink-0 shadow-sm">
                      <ActiveIcon className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="font-display text-2xl font-extrabold text-slate-900">
                      {t(`coverage.features.${selected}.title`)}
                    </h2>
                  </div>

                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {t(`coverage.features.${selected}.detail`)}
                  </p>

                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700 mb-1.5">
                      {t('publicPages.features.dataFlow')}
                    </div>
                    <div className="font-mono text-xs text-slate-700 leading-relaxed">
                      {t(`coverage.features.${selected}.preview`)}
                    </div>
                  </div>

                  <div className="pt-3 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <CheckCircle className="w-4 h-4 text-teal-600" /> Available across Patient, Clinician & Admin Portals
                    </span>
                    <Link to="/login" className="btn-primary text-xs !px-4 !py-2">
                      Try Live Demo <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Accordion */}
          <div className="lg:hidden space-y-3">
            {features.map((item, i) => {
              const Icon = item.icon;
              const isOpen = expanded === i;
              return (
                <div key={i} className="card !p-0 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : i)}
                    className="w-full p-5 flex items-start gap-3.5 text-start hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="w-10 h-10 bg-teal-50 border border-teal-500/20 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-5 h-5 text-teal-700" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">{item.tag}</div>
                      <h3 className="font-display font-bold text-slate-900 mt-0.5">{t(`coverage.features.${i}.title`)}</h3>
                      <p className="text-sm text-slate-600 mt-1">{t(`coverage.features.${i}.short`)}</p>
                      {isOpen && (
                        <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                          <p className="text-sm text-slate-700 leading-relaxed">{t(`coverage.features.${i}.detail`)}</p>
                          <div className="rounded-xl bg-teal-50/70 border border-teal-500/15 p-3.5 text-xs">
                            <div className="font-bold text-teal-800 mb-1">{t('publicPages.features.dataFlow')}</div>
                            <div className="font-mono text-slate-700">{t(`coverage.features.${i}.preview`)}</div>
                          </div>
                        </div>
                      )}
                    </div>
                    <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 mt-1 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
