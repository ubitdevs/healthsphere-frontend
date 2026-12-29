import { Link } from 'react-router-dom';
import {
  HeartPulse, Brain, Shield, Cloud, Database, Scan, Activity,
  ArrowRight, CheckCircle, TrendingDown, Zap, BarChart3, Clock, Users,
  Lock, FileCheck2, Building2, ArrowUpRight, Stethoscope,
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

function CountUp({
  end,
  suffix = '',
  prefix = '',
  decimals = 0,
  duration = 1.1,
}: {
  end: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  duration?: number;
}) {
  const [count, setCount] = useState(end);
  const ref = useRef<HTMLSpanElement | null>(null);
  const animated = useRef(false);

  useEffect(() => {
    let frameId = 0;
    const startAnimation = () => {
      if (animated.current) return;
      animated.current = true;
      const startTime = performance.now();
      const totalMs = duration * 1000;
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startTime) / totalMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = end * eased;
        setCount(progress >= 1 ? end : decimals > 0 ? Number(current.toFixed(decimals)) : Math.round(current));
        if (progress < 1) frameId = requestAnimationFrame(tick);
      };
      setCount(0);
      frameId = requestAnimationFrame(tick);
    };

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setCount(end);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          startAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [end, decimals, duration]);

  const formatted = decimals > 0 ? count.toFixed(decimals) : String(count);
  return (
    <span ref={ref} className="tabular-metric">
      {prefix}{formatted}{suffix}
    </span>
  );
}

export default function LandingPage() {
  const { t } = useTranslation();
  const [pricingAnnual, setPricingAnnual] = useState(false);
  const [heroTab, setHeroTab] = useState<'patient' | 'clinician' | 'insights'>('patient');

  const problems = [
    { icon: Database, color: 'text-rose-600 bg-rose-50 border-rose-200/70' },
    { icon: TrendingDown, color: 'text-amber-600 bg-amber-50 border-amber-200/70' },
    { icon: Clock, color: 'text-sky-600 bg-sky-50 border-sky-200/70' },
    { icon: Users, color: 'text-indigo-600 bg-indigo-50 border-indigo-200/70' },
  ];

  const features = [
    { icon: Database },
    { icon: Brain },
    { icon: Scan },
    { icon: Cloud },
    { icon: Activity },
    { icon: Shield },
  ];

  const steps = [
    { icon: Database },
    { icon: Zap },
    { icon: Brain },
    { icon: BarChart3 },
  ];

  const stats = [
    { end: 40, suffix: '%', decimals: 0 },
    { end: 3, suffix: '+', decimals: 0 },
    { end: 99.9, suffix: '%', decimals: 1 },
    { end: 10, suffix: 'K+', decimals: 0 },
  ];

  const plans = [
    { priceM: 199, priceA: 179, features: 5 },
    { priceM: 499, priceA: 449, popular: true, features: 6 },
    { priceM: 999, priceA: 899, features: 7 },
  ];

  return (
    <div className="pt-16">
      {/* ── Luminous Sunlit Clinical Hero ── */}
      <section className="relative overflow-hidden border-b border-slate-200/75 bg-luminous-mesh">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-clinical-dots opacity-55" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div className="eyebrow-pill">
                <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
                {t('landing.eyebrow')}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-slate-900 leading-[1.06]">
                {t('landing.titleStart')}{' '}
                <span className="text-[#0f766e]">
                  {t('landing.titleEmphasis')}
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                {t('landing.description')}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/login" className="btn-primary !px-7 !py-3.5 text-sm">
                  {t('landing.getStarted')} <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/contact" className="btn-secondary !px-7 !py-3.5 text-sm">
                  {t('landing.bookDemo')}
                </Link>
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 border-t border-slate-200/75">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-teal-600" /> {t('coverage.landing.noCard')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-teal-600" /> {t('coverage.landing.freeDemo')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-teal-600" /> Patient-Controlled Consent
                </span>
              </div>
            </div>

            {/* Right Interactive Luminous Glass Product Showcase */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-white/90 bg-white/90 backdrop-blur-xl p-5 sm:p-6 shadow-elevated ring-1 ring-slate-200/70 space-y-5">
                {/* Interactive Mode Switcher inside Showcase */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-[#0f766e] flex items-center justify-center shadow-sm">
                      <HeartPulse className="w-4 h-4 text-white" />
                    </span>
                    <div>
                      <div className="font-display text-sm font-bold text-slate-900">HealthSphere Live Preview</div>
                      <div className="text-[11px] text-slate-500">Interactive clinical workspace</div>
                    </div>
                  </div>
                  <div className="inline-flex rounded-full bg-slate-100 p-0.5 border border-slate-200/80">
                    {[
                      { id: 'patient' as const, label: 'Patient' },
                      { id: 'clinician' as const, label: 'Clinician' },
                      { id: 'insights' as const, label: 'AI Trends' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setHeroTab(tab.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all whitespace-nowrap ${
                          heroTab === tab.id
                            ? 'bg-white text-teal-700 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {heroTab === 'patient' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-slate-50 border border-teal-500/15 p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                            {t('coverage.landing.bpTrend')} · {t('coverage.landing.patient')}
                          </div>
                          <div className="mt-1 flex items-baseline gap-2">
                            <span className="font-display text-3xl font-extrabold text-slate-900 tabular-metric">128/82</span>
                            <span className="text-xs font-mono text-slate-500">mmHg</span>
                          </div>
                        </div>
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                          {t('coverage.landing.bpChange')}
                        </span>
                      </div>
                      <svg viewBox="0 0 320 68" className="w-full h-16 overflow-visible" aria-hidden="true">
                        <defs>
                          <linearGradient id="daylightBpFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#0d9488" stopOpacity="0.22" />
                            <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M0 16 C40 20, 75 26, 120 30 C165 34, 210 38, 255 44 C285 46, 305 48, 320 50 L320 68 L0 68 Z"
                          fill="url(#daylightBpFill)"
                        />
                        <path
                          d="M0 16 C40 20, 75 26, 120 30 C165 34, 210 38, 255 44 C285 46, 305 48, 320 50"
                          fill="none"
                          stroke="#0d9488"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                        <circle cx="320" cy="50" r="4.5" fill="#0d9488" stroke="#ffffff" strokeWidth="2" />
                      </svg>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-slate-50/90 border border-slate-200/75 p-3.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 mb-1">
                          <Brain className="w-3.5 h-3.5" />
                          <span>{t('coverage.landing.aiInsight')}</span>
                        </div>
                        <div className="text-sm font-bold text-slate-900">{t('coverage.landing.cholesterol')}</div>
                        <div className="mt-1 font-mono text-[11px] text-emerald-700">HbA1c 7.8% → 6.5%</div>
                      </div>
                      <div className="rounded-2xl bg-slate-50/90 border border-slate-200/75 p-3.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 mb-1">
                          <FileCheck2 className="w-3.5 h-3.5" />
                          <span>{t('coverage.landing.ocrComplete')}</span>
                        </div>
                        <div className="text-sm font-bold text-slate-900">{t('coverage.landing.docsDigitized')}</div>
                        <div className="mt-1 font-mono text-[11px] text-slate-500">Indexed to timeline</div>
                      </div>
                    </div>
                  </div>
                )}

                {heroTab === 'clinician' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {[
                        { label: 'Active Roster', val: '12', sub: 'Patients' },
                        { label: 'OCR Digitized', val: '100%', sub: 'Records' },
                        { label: 'Avg Review', val: '2.1m', sub: 'Per visit' },
                      ].map((m) => (
                        <div key={m.label} className="rounded-2xl bg-slate-50 border border-slate-200/75 p-3">
                          <div className="text-[11px] text-slate-500">{m.label}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-metric mt-1">{m.val}</div>
                          <div className="text-[11px] text-teal-700 font-medium">{m.sub}</div>
                        </div>
                      ))}
                    </div>
                    {[
                      { name: 'Ahmed Khan', tags: 'Hypertension · Type 2 Diabetes', status: 'Labs Updated' },
                      { name: 'Fatima Zahra', tags: 'Preventive Cardiology', status: 'Confirmed Visit' },
                    ].map((row) => (
                      <div key={row.name} className="flex items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200/80 p-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-500/20 flex items-center justify-center text-teal-700 font-bold text-xs shrink-0">
                            {row.name.split(' ').map((n) => n[0]).join('')}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 truncate">{row.name}</div>
                            <div className="text-xs text-slate-500 truncate">{row.tags}</div>
                          </div>
                        </div>
                        <span className="badge-teal whitespace-nowrap shrink-0">{row.status}</span>
                      </div>
                    ))}
                  </div>
                )}

                {heroTab === 'insights' && (
                  <div className="space-y-3">
                    {[
                      { title: 'Glycemic Control Improving', detail: 'HbA1c decreased from 7.8% to 6.5% over 8 months across 3 lab panels.', badge: 'Positive', cls: 'badge-green' },
                      { title: 'Lipid Panel Within Target', detail: 'Total cholesterol improved 19% (220 to 178 mg/dL) with steady LDL reduction.', badge: 'Optimal', cls: 'badge-teal' },
                      { title: 'Blood Pressure Watch', detail: 'Latest reading 128/82 mmHg approaches target; monitor morning medication timing.', badge: 'Monitor', cls: 'badge-yellow' },
                    ].map((ins) => (
                      <div key={ins.title} className="rounded-2xl bg-slate-50/90 border border-slate-200/75 p-3.5">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-bold text-slate-900">{ins.title}</span>
                          <span className={ins.cls}>{ins.badge}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{ins.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Problem Statement ── */}
      <section className="py-20 bg-[#f4f7fa]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">The Clinical Challenge</span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
              {t('coverage.landing.problemTitle')}
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              {t('coverage.landing.problemDescription')}
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {problems.map((p, i) => (
              <div key={i} className="card flex flex-col">
                <div className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${p.color}`}>
                  <p.icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-slate-900 mb-2">{t(`coverage.landing.problems.${i}.title`)}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{t(`coverage.landing.problems.${i}.description`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Unified Solution Pillars ── */}
      <section className="py-20 bg-white border-y border-slate-200/75">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-teal-700">Unified Architecture</span>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
                {t('coverage.landing.solutionTitle')}
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                {t('coverage.landing.solutionDescription')}
              </p>
            </div>
            <Link to="/features" className="btn-secondary shrink-0">
              Explore Platform Capabilities <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: Database, index: '01' },
              { icon: Brain, index: '02' },
              { icon: Scan, index: '03' },
              { icon: Cloud, index: '04' },
            ].map((s, i) => (
              <div key={i} className="rounded-2xl border border-slate-200/80 bg-white p-6 hover:border-teal-500/40 hover:shadow-surface transition-all">
                <div className="flex items-center justify-between mb-5">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-500/20 flex items-center justify-center">
                    <s.icon className="w-5 h-5 text-teal-700" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-400">{s.index}</span>
                </div>
                <h3 className="font-display font-bold text-slate-900 mb-1.5">{t(`coverage.landing.solutionSteps.${i}.title`)}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{t(`coverage.landing.solutionSteps.${i}.description`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4-Stage Pipeline ── */}
      <section className="py-20 bg-[#f4f7fa]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">Data Pipeline</span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-slate-900">{t('coverage.landing.howTitle')}</h2>
            <p className="mt-3 text-base text-slate-600">{t('coverage.landing.howDescription')}</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((s, i) => (
              <div key={i} className="card flex flex-col">
                <div className="flex items-center justify-between mb-5">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#0f766e] text-white font-mono text-xs font-bold shadow-sm">
                    0{i + 1}
                  </span>
                  <s.icon className="w-5 h-5 text-teal-600" />
                </div>
                <h3 className="font-display font-bold text-slate-900 mb-2">{t(`coverage.landing.pipelineSteps.${i}.title`)}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{t(`coverage.landing.pipelineSteps.${i}.description`)}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link to="/how-it-works" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800">
              Inspect Live HL7/FHIR Pipeline Samples <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Radiant Viridian-Sky Metrics Band ── */}
      <section className="relative bg-[#0f766e] py-16 overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((s, i) => (
              <div key={i} className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-6 text-center">
                <div className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
                  <CountUp end={s.end} suffix={s.suffix} decimals={s.decimals} />
                </div>
                <div className="mt-2 text-xs uppercase tracking-wider font-semibold text-teal-50">
                  {t(`coverage.landing.stats.${i}`)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features Grid ── */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">Platform Suite</span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-slate-900">{t('coverage.landing.featuresTitle')}</h2>
            <p className="mt-3 text-base text-slate-600">{t('coverage.landing.featuresDescription')}</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <div key={i} className="card hover:border-teal-500/35">
                <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-500/15 flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-teal-700" />
                </div>
                <h3 className="font-display font-bold text-slate-900 mb-2">{t(`coverage.landing.features.${i}.title`)}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{t(`coverage.landing.features.${i}.description`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Institutional Trust ── */}
      <section className="py-20 bg-[#f4f7fa] border-t border-slate-200/75">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">Clinical Validation</span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-slate-900">{t('coverage.landing.trustedTitle')}</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { name: 'Karachi General Hospital' },
              { name: 'Lahore Medical Center' },
              { name: 'Aga Khan Diagnostic Lab' },
            ].map((testimonial, i) => (
              <div key={i} className="card flex flex-col justify-between">
                <p className="text-slate-700 text-sm leading-relaxed mb-6">
                  "{t(`coverage.landing.testimonials.${i}.quote`)}"
                </p>
                <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-500/15 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4 text-teal-700" />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">{testimonial.name}</div>
                    <div className="text-xs text-slate-500">{t(`coverage.landing.testimonials.${i}.role`)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Luminous Pricing Preview ── */}
      <section className="py-20 bg-white border-t border-slate-200/75" id="pricing">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">Transparent Licensing</span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-slate-900 mb-5">{t('coverage.landing.pricingTitle')}</h2>
            <div className="inline-flex items-center rounded-full bg-slate-100 p-1 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setPricingAnnual(false)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  !pricingAnnual ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('coverage.landing.monthly')}
              </button>
              <button
                type="button"
                onClick={() => setPricingAnnual(true)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  pricingAnnual ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('coverage.landing.annual')} <span className="text-teal-700">{t('coverage.landing.save10')}</span>
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {plans.map((p, i) => (
              <div
                key={i}
                className={`relative rounded-2xl p-7 flex flex-col justify-between transition-all ${
                  p.popular
                    ? 'bg-white border-2 border-teal-500 shadow-glow-teal'
                    : 'card'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {t(`coverage.landing.plans.${i}.name`)}
                    </h3>
                    {p.popular && (
                      <span className="rounded-full bg-teal-600 px-3 py-0.5 text-[11px] font-semibold text-white">
                        {t('coverage.landing.mostPopular')}
                      </span>
                    )}
                  </div>
                  <div className="mb-6 flex items-baseline gap-1">
                    <span className="font-display text-4xl font-extrabold tabular-metric text-slate-900">
                      ${pricingAnnual ? p.priceA : p.priceM}
                    </span>
                    <span className="text-sm text-slate-500">{t('coverage.landing.perMonth')}</span>
                  </div>
                  <ul className="space-y-3 mb-8">
                    {Array.from({ length: p.features }, (_, j) => (
                      <li key={j} className="flex items-start gap-2.5 text-sm text-slate-600">
                        <CheckCircle className="w-4 h-4 mt-0.5 shrink-0 text-teal-600" />
                        <span>{t(`coverage.landing.plans.${i}.features.${j}`)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={i === 2 ? '/contact' : '/login'}
                  className={p.popular ? 'btn-primary w-full justify-center' : 'btn-secondary w-full justify-center'}
                >
                  {i === 2 ? t('coverage.landing.sales') : t('coverage.landing.getStarted')}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final Radiant CTA Banner ── */}
      <section className="py-20 bg-[#f4f7fa]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-[#0f766e] p-10 sm:p-14 text-center shadow-glow-teal">
            <div className="relative max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-xs font-semibold text-white mb-5">
                <Stethoscope className="w-3.5 h-3.5" /> Interactive Demo Ready
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mb-4">
                {t('coverage.landing.ctaTitle')}
              </h2>
              <p className="text-base text-teal-50 mb-8 leading-relaxed">
                {t('coverage.landing.ctaDescription')}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-teal-800 shadow-sm hover:bg-teal-50 transition-colors"
                >
                  {t('coverage.landing.startDemo')} <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  {t('coverage.landing.sales')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
