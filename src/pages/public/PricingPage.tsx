import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, ArrowRight, ShieldCheck, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const PLANS = [
  { priceM: 199, priceA: 179, featureCount: 5 },
  { priceM: 499, priceA: 449, popular: true, featureCount: 6 },
  { priceM: 999, priceA: 899, featureCount: 7 },
];

const FAQS = [
  {
    q: 'Can we try HealthSphere before committing to a plan?',
    a: 'Yes. You can sign in immediately with our interactive Patient, Clinician, and Administrator demo portals — no credit card required.',
  },
  {
    q: 'Is patient data encrypted and HIPAA-aligned?',
    a: 'All records are encrypted in transit and at rest with role-based access controls, audit logging, and granular patient consent per facility.',
  },
  {
    q: 'Can we switch plans or add more facilities later?',
    a: 'Plans scale seamlessly as your clinic or hospital network expands. Contact our team anytime for custom enterprise onboarding.',
  },
];

export default function PricingPage() {
  const { t } = useTranslation();
  const [annual, setAnnual] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="pt-16">
      <section className="relative overflow-hidden border-b border-slate-200/75 bg-luminous-mesh py-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-clinical-dots opacity-50" />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="eyebrow-pill mb-5">
            <span className="w-2 h-2 rounded-full bg-teal-500" />
            {t('footer.pricing')}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-slate-900 mb-4">
            {t('coverage.landing.pricingTitle')}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto mb-8">
            Transparent, predictable licensing for independent clinics, multi-specialty hospitals, and regional health networks.
          </p>

          <div className="inline-flex items-center rounded-full bg-white p-1 border border-slate-200/90 shadow-sm">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`px-5 py-2 rounded-full text-xs font-semibold transition-all ${
                !annual ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('coverage.landing.monthly')}
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`px-5 py-2 rounded-full text-xs font-semibold transition-all ${
                annual ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('coverage.landing.annual')} <span className={annual ? 'text-teal-100' : 'text-teal-700'}>{t('coverage.landing.save10')}</span>
            </button>
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#f4f7fa]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-3 gap-6">
            {PLANS.map((p, i) => (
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
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {t(`coverage.landing.plans.${i}.name`)}
                    </h2>
                    {p.popular && (
                      <span className="rounded-full bg-teal-600 px-3 py-0.5 text-[11px] font-semibold text-white">
                        {t('coverage.landing.mostPopular')}
                      </span>
                    )}
                  </div>
                  <div className="mb-6 flex items-baseline gap-1">
                    <span className="font-display text-4xl font-extrabold tabular-metric text-slate-900">
                      ${annual ? p.priceA : p.priceM}
                    </span>
                    <span className="text-sm text-slate-500">{t('coverage.landing.perMonth')}</span>
                  </div>
                  <ul className="space-y-3 mb-8">
                    {Array.from({ length: p.featureCount }, (_, j) => (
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
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-10 card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-teal-500/25 bg-white">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-900">Need a custom hospital network deployment?</h3>
                <p className="text-sm text-slate-600 mt-0.5">
                  We support on-premise deployments, HL7/FHIR connectors, and dedicated clinical onboarding.
                </p>
              </div>
            </div>
            <Link to="/contact" className="btn-primary whitespace-nowrap shrink-0">
              {t('coverage.landing.sales')}
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white border-t border-slate-200/75">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">Questions</span>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-slate-900">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={idx} className="card !p-0 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-start hover:bg-slate-50/70 transition-colors"
                  >
                    <span className="font-display font-semibold text-slate-900 text-sm sm:text-base">{item.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                  </button>
                  {open && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
