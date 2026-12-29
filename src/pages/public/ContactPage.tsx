import { useEffect, useState } from 'react';
import { Mail, Phone, Building, CheckCircle, Send, ArrowLeft, AlertTriangle, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { contactApi } from '../../api/endpoints';
import toast from 'react-hot-toast';

export default function ContactPage() {
  const { t } = useTranslation();
  const [form, setForm] = useState({ name: '', email: '', organization: '', message: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [contactInfo, setContactInfo] = useState({
    supportEmail: 'contact@healthsphere.ai',
    supportPhone: '+92-21-3456-7890',
    officeAddress: 'Shahrah-e-Faisal, Karachi, Pakistan',
  });

  useEffect(() => {
    contactApi
      .info()
      .then((res) => {
        if (res.data) {
          setContactInfo((prev) => ({
            supportEmail: res.data.supportEmail || prev.supportEmail,
            supportPhone: res.data.supportPhone || prev.supportPhone,
            officeAddress: res.data.officeAddress || prev.officeAddress,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = t('publicPages.contact.nameRequired');
    if (!form.email.trim()) errs.email = t('publicPages.contact.emailRequired');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = t('publicPages.contact.invalidEmail');
    if (!form.organization.trim()) errs.organization = t('publicPages.contact.organizationRequired');
    if (!form.message.trim()) errs.message = t('publicPages.contact.messageRequired');
    else if (form.message.trim().length < 10) errs.message = t('publicPages.contact.messageMinLength');
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await contactApi.submit({
        name: form.name.trim(),
        email: form.email.trim(),
        organization: form.organization.trim(),
        message: form.message.trim(),
      });
      setSubmitted(true);
      toast.success(t('publicPages.contact.messageSent'));
    } catch (err: any) {
      setSubmitError(err?.response?.data?.message || err?.message || 'Could not send your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="pt-16 min-h-[82vh] flex items-center justify-center bg-[#f4f7fa] px-4">
        <div className="card text-center max-w-md w-full p-8">
          <div className="w-16 h-16 bg-teal-50 border border-teal-500/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-8 h-8 text-teal-600" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 mb-2">{t('publicPages.contact.messageSent')}</h1>
          <p className="text-sm text-slate-600 mb-7 leading-relaxed">{t('publicPages.contact.sentDescription')}</p>
          <button
            type="button"
            onClick={() => { setSubmitted(false); setForm({ name: '', email: '', organization: '', message: '' }); }}
            className="btn-primary w-full justify-center"
          >
            <ArrowLeft className="w-4 h-4" /> {t('publicPages.contact.sendAnother')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-16">
      <section className="relative overflow-hidden border-b border-slate-200/75 bg-luminous-mesh py-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-clinical-dots opacity-50" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="eyebrow-pill mb-5">
            <span className="w-2 h-2 rounded-full bg-teal-500" />
            {t('publicPages.contact.eyebrow')}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-slate-900 mb-4">
            {t('publicPages.contact.title')}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto">
            {t('publicPages.contact.description')}
          </p>
        </div>
      </section>

      <section className="py-16 bg-[#f4f7fa]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Radiant Clinical Teal Concierge Card */}
            <div className="lg:col-span-5 rounded-3xl bg-[#0f766e] text-white p-7 space-y-6 shadow-glow-teal">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-teal-100 mb-1.5">
                  Enterprise & Clinical Desk
                </div>
                <h2 className="font-display text-2xl font-bold text-white">Direct Channels</h2>
                <p className="text-xs text-teal-50/90 mt-1.5 leading-relaxed">
                  Reach our onboarding and integration engineers directly for hospital demos or API inquiries.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3.5 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 p-3.5">
                  <Mail className="w-4 h-4 text-white mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">{t('coverage.contact.email')}</div>
                    <div className="text-xs text-teal-50 truncate mt-0.5">{contactInfo.supportEmail}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3.5 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 p-3.5">
                  <Phone className="w-4 h-4 text-white mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">{t('coverage.contact.phone')}</div>
                    <div className="text-xs text-teal-50 mt-0.5">{contactInfo.supportPhone}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3.5 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 p-3.5">
                  <Building className="w-4 h-4 text-white mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">{t('coverage.contact.office')}</div>
                    <div className="text-xs text-teal-50 mt-0.5">{contactInfo.officeAddress}</div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/20 flex items-center gap-2 text-xs text-teal-50">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>Typical response time: under 24 business hours</span>
              </div>
            </div>

            {/* Form */}
            <div className="lg:col-span-7">
              <form onSubmit={handleSubmit} className="card space-y-4">
                {submitError && (
                  <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> {submitError}
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('publicPages.contact.fullName')} *</label>
                    <input
                      type="text"
                      className={`input-field ${errors.name ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-200' : ''}`}
                      placeholder={t('coverage.contact.namePlaceholder')}
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                    {errors.name && <p className="text-rose-600 text-xs mt-1">{errors.name}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('coverage.contact.email')} *</label>
                    <input
                      type="email"
                      className={`input-field ${errors.email ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-200' : ''}`}
                      placeholder={t('coverage.contact.emailPlaceholder')}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                    {errors.email && <p className="text-rose-600 text-xs mt-1">{errors.email}</p>}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('publicPages.contact.organization')} *</label>
                  <input
                    type="text"
                    className={`input-field ${errors.organization ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-200' : ''}`}
                    placeholder={t('coverage.contact.organizationPlaceholder')}
                    value={form.organization}
                    onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  />
                  {errors.organization && <p className="text-rose-600 text-xs mt-1">{errors.organization}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('publicPages.contact.message')} *</label>
                  <textarea
                    rows={4}
                    className={`input-field resize-none ${errors.message ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-200' : ''}`}
                    placeholder={t('coverage.contact.messagePlaceholder')}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                  {errors.message && <p className="text-rose-600 text-xs mt-1">{errors.message}</p>}
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full justify-center !py-3"
                >
                  {submitting ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/30 border-t-white" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {submitting ? t('common.sending') : t('common.send')}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
