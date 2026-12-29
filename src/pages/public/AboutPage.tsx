import { Link } from 'react-router-dom';
import { ArrowRight, Layers, ShieldCheck, Activity } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const team = [
  { name: 'Raza Jaun', initials: 'RJ', gradient: 'from-teal-500 to-teal-700' },
  { name: 'Ahshan Khan', initials: 'AK', gradient: 'from-sky-500 to-teal-600' },
  { name: 'Aarij Farhan', initials: 'AF', gradient: 'from-indigo-500 to-sky-600' },
  { name: 'Rayyan Sohail', initials: 'RS', gradient: 'from-emerald-500 to-teal-600' },
  { name: 'Moazzam Ali', initials: 'MA', gradient: 'from-cyan-500 to-sky-600' },
];

export default function AboutPage() {
  const { t } = useTranslation();

  return (
    <div className="pt-16">
      <section className="relative overflow-hidden border-b border-slate-200/75 bg-luminous-mesh py-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-clinical-dots opacity-50" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="eyebrow-pill mb-5">
            <span className="w-2 h-2 rounded-full bg-teal-500" />
            {t('publicPages.about.eyebrow')}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-slate-900 mb-5">
            {t('publicPages.about.mission')}
          </h1>
          <p className="text-base sm:text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed">
            {t('publicPages.about.missionDescription')}
          </p>
        </div>
      </section>

      <section className="py-16 bg-[#f4f7fa]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              { icon: Layers, label: t('publicPages.about.problem'), text: t('publicPages.about.problemDescription') },
              { icon: Activity, label: t('publicPages.about.solution'), text: t('publicPages.about.solutionDescription') },
              { icon: ShieldCheck, label: t('publicPages.about.impact'), text: t('publicPages.about.impactDescription') },
            ].map((item, i) => (
              <div key={i} className="card">
                <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-500/20 flex items-center justify-center mb-4">
                  <item.icon className="w-5 h-5 text-teal-700" />
                </div>
                <div className="font-display text-xs font-bold uppercase tracking-wider text-teal-700 mb-2">
                  {item.label}
                </div>
                <p className="text-slate-600 text-sm leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="team" className="py-16 bg-white border-t border-slate-200/75">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">Engineering & Research</span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-slate-900 mb-3">{t('publicPages.about.team')}</h2>
            <p className="text-slate-600 text-sm sm:text-base">{t('publicPages.about.teamDescription')}</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {team.map((member, i) => (
              <div key={i} className="card flex flex-col">
                <div className="flex items-center gap-3.5 mb-4">
                  <div className={`w-12 h-12 rounded-2xl bg-[#0f766e] text-white flex items-center justify-center font-display text-base font-bold shrink-0 shadow-sm`}>
                    {member.initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-slate-900 text-base truncate">{member.name}</h3>
                    <p className="text-teal-700 text-xs font-semibold">{t(`coverage.about.team.${i}.role`)}</p>
                  </div>
                </div>
                <p className="text-slate-600 text-sm leading-relaxed">{t(`coverage.about.team.${i}.bio`)}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-2xl bg-white border border-slate-200/80 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs sm:text-sm font-mono text-slate-600 text-center sm:text-start">
              {t('coverage.about.builtWith')}
            </p>
            <Link to="/contact" className="btn-primary text-xs shrink-0">
              Partner With Us <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
