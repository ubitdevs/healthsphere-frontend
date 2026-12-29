import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Database, Zap, Brain, BarChart3, ArrowRight, Code2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const stages = [
  {
    icon: Database,
    protocol: 'HL7 / FHIR R4',
    sample: JSON.stringify(
      {
        source: 'Karachi General Hospital',
        type: 'Lab Result',
        test: 'HbA1c',
        value: '7.2%',
        date: '2024-03-10',
      },
      null,
      2,
    ),
  },
  {
    icon: Zap,
    protocol: 'Schema Normalization',
    sample: JSON.stringify(
      {
        patient_id: 'p-1234',
        metric: 'hba1c',
        value: 7.2,
        unit: '%',
        normalized_date: '2024-03-10T00:00:00Z',
        category: 'metabolic',
      },
      null,
      2,
    ),
  },
  {
    icon: Brain,
    protocol: 'Clinical AI Engine',
    sample: JSON.stringify(
      {
        insight: 'HbA1c improving: 7.5% -> 7.2% in 90 days',
        trend: 'down',
        severity: 'positive',
        recommendation: 'Continue current treatment plan',
      },
      null,
      2,
    ),
  },
  {
    icon: BarChart3,
    protocol: 'Unified Dashboard',
    sample: JSON.stringify(
      {
        timeline: 'Patient Longitudinal View',
        readings: [
          { month: 'Jan', bp: '145/90 mmHg' },
          { month: 'Mar', bp: '138/85 mmHg' },
          { month: 'Jun', bp: '130/85 mmHg' },
          { month: 'Aug', bp: '128/82 mmHg' },
        ],
        target: '< 130/85 mmHg',
      },
      null,
      2,
    ),
  },
];

export default function HowItWorksPage() {
  const [activeStage, setActiveStage] = useState(0);
  const { t } = useTranslation();
  const ActiveIcon = stages[activeStage].icon;

  return (
    <div className="pt-16">
      <section className="relative overflow-hidden border-b border-slate-200/75 bg-luminous-mesh py-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-clinical-dots opacity-50" />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="eyebrow-pill mb-5">
            <span className="w-2 h-2 rounded-full bg-teal-500" />
            {t('publicPages.howItWorks.eyebrow')}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-slate-900 mb-5">
            {t('publicPages.howItWorks.title')}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            {t('publicPages.howItWorks.description')}
          </p>
        </div>
      </section>

      <section className="py-16 bg-[#f4f7fa]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Luminous 4-Stage Stepper */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {stages.map((s, i) => {
              const active = activeStage === i;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveStage(i)}
                  className={`p-4 rounded-2xl text-start transition-all border ${
                    active
                      ? 'bg-[#0f766e] text-white border-teal-500 shadow-glow-teal'
                      : 'bg-white border-slate-200/80 text-slate-700 hover:border-teal-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-teal-50 text-teal-700'
                      }`}
                    >
                      0{i + 1}
                    </span>
                    <s.icon className={`w-4 h-4 ${active ? 'text-teal-50' : 'text-teal-600'}`} />
                  </div>
                  <div className={`font-display text-sm font-bold ${active ? 'text-white' : 'text-slate-900'}`}>
                    {t(`coverage.howStages.${i}.title`)}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${active ? 'text-teal-100' : 'text-slate-500'}`}>
                    {s.protocol}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Stage Inspector */}
          <div className="card !p-7 sm:!p-10">
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <div className="eyebrow-pill">
                  {t('publicPages.howItWorks.stage', { current: activeStage + 1 })}
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#0f766e] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <ActiveIcon className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {t(`coverage.howStages.${activeStage}.title`)}
                  </h2>
                </div>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                  {t(`coverage.howStages.${activeStage}.description`)}
                </p>
                <div className="pt-2 flex items-center gap-3">
                  {activeStage < stages.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setActiveStage((s) => s + 1)}
                      className="btn-secondary text-xs !px-4 !py-2"
                    >
                      Next Stage <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <Link to="/login" className="btn-primary text-xs !px-4 !py-2">
                      Experience Live Dashboard <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl bg-slate-50 border border-slate-200/90 overflow-hidden shadow-surface">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 bg-white">
                    <div className="flex items-center gap-2 text-xs font-bold text-teal-800">
                      <Code2 className="w-4 h-4 text-teal-600" />
                      {t(`coverage.howStages.${activeStage}.sampleTitle`)}
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {stages[activeStage].protocol}
                    </span>
                  </div>
                  <pre className="p-5 font-mono text-xs text-slate-800 overflow-x-auto leading-relaxed">
                    {stages[activeStage].sample}
                  </pre>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-1.5 flex-wrap pt-2">
            {stages.map((_, i) => (
              <div key={i} className="flex items-center">
                <button
                  type="button"
                  onClick={() => setActiveStage(i)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    i <= activeStage
                      ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-500/25'
                      : 'bg-white text-slate-400 border border-slate-200'
                  }`}
                >
                  {t(`coverage.howStages.${i}.title`)}
                </button>
                {i < 3 && (
                  <ArrowRight className={`w-4 h-4 mx-1.5 ${i < activeStage ? 'text-teal-600' : 'text-slate-300'}`} />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
