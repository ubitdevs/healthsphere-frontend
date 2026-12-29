import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartPulse, Mail, MapPin, Phone, ArrowRight, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';

export default function Footer() {
  const { t } = useTranslation();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail('');
    toast.success(t('footer.subscribed'));
  };

  return (
    <footer className="relative bg-white text-slate-600 border-t border-slate-200/80">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-slate-200"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#0f766e] flex items-center justify-center shadow-sm shadow-teal-600/20">
                <HeartPulse className="w-5 h-5 text-white" />
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">
                Health<span className="text-teal-600">Sphere</span>
              </span>
            </Link>
            <p className="text-sm text-slate-500 leading-relaxed max-w-sm">
              {t('landing.description')}
            </p>
            <div className="space-y-2 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" /> Karachi, Pakistan
              </div>
              <a href="mailto:contact@healthsphere.ai" className="flex items-center gap-2 hover:text-teal-700 transition-colors">
                <Mail className="w-3.5 h-3.5 text-teal-600 shrink-0" /> contact@healthsphere.ai
              </a>
              <a href="tel:+922134567890" className="flex items-center gap-2 hover:text-teal-700 transition-colors">
                <Phone className="w-3.5 h-3.5 text-teal-600 shrink-0" /> +92-21-3456-7890
              </a>
            </div>
          </div>

          {/* Product */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-4">{t('footer.product')}</h4>
            <ul className="space-y-2.5 text-sm text-slate-500">
              <li><Link to="/features" className="hover:text-teal-700 transition-colors">{t('nav.features')}</Link></li>
              <li><Link to="/how-it-works" className="hover:text-teal-700 transition-colors">{t('nav.howItWorks')}</Link></li>
              <li><Link to="/pricing" className="hover:text-teal-700 transition-colors">{t('footer.pricing')}</Link></li>
              <li><Link to="/legal/security" className="hover:text-teal-700 transition-colors">{t('footer.security')}</Link></li>
              <li><Link to="/legal/api-docs" className="hover:text-teal-700 transition-colors">{t('footer.apiDocs')}</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-4">{t('footer.company')}</h4>
            <ul className="space-y-2.5 text-sm text-slate-500">
              <li><Link to="/about" className="hover:text-teal-700 transition-colors">{t('footer.about')}</Link></li>
              <li><Link to="/about#team" className="hover:text-teal-700 transition-colors">{t('publicPages.about.team')}</Link></li>
              <li><Link to="/legal/careers" className="hover:text-teal-700 transition-colors">{t('footer.careers')}</Link></li>
              <li><Link to="/legal/blog" className="hover:text-teal-700 transition-colors">{t('footer.blog')}</Link></li>
              <li><Link to="/contact" className="hover:text-teal-700 transition-colors">{t('nav.contact')}</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-4">{t('footer.stayUpdated')}</h4>
            <p className="text-sm text-slate-500 mb-4 leading-relaxed">
              {t('footer.newsletterDescription')}
            </p>
            {subscribed ? (
              <div className="flex items-center gap-2 rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-2.5 text-sm text-teal-800 font-medium">
                <CheckCircle className="w-4 h-4 text-teal-600 shrink-0" />
                <span>{t('footer.subscribed')}</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  aria-label={t('footer.emailPlaceholder')}
                  placeholder={t('footer.emailPlaceholder')}
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  required
                  className="input-field flex-1 min-w-0"
                />
                <button
                  type="submit"
                  aria-label="Subscribe to newsletter"
                  className="btn-primary !px-3.5 shrink-0"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-3 py-1 text-[11px] font-medium text-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              All Systems Operational · 99.9% SLA
            </div>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-slate-200/80 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <p>{t('footer.copyright')}</p>
          <div className="flex flex-wrap justify-center gap-6">
            <Link to="/legal/privacy" className="hover:text-teal-700 transition-colors">{t('footer.privacy')}</Link>
            <Link to="/legal/terms" className="hover:text-teal-700 transition-colors">{t('footer.terms')}</Link>
            <Link to="/legal/hipaa" className="hover:text-teal-700 transition-colors">{t('footer.hipaa')}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
