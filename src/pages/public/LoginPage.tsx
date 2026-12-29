import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { authApi } from '../../api/endpoints';
import { authErrorMessage } from './authError';
import {
  HeartPulse, Eye, EyeOff, User, Stethoscope, Shield,
  Mail, Lock, ArrowRight, CheckCircle, Activity, ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import SelectField from '../../components/form/SelectField';
import DatePickerField from '../../components/form/DatePickerField';

export default function LoginPage() {
  const { login, loginDemo, isAuthenticated, user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'patient' | 'clinician'>('patient');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [facilityName, setFacilityName] = useState('');

  useEffect(() => {
    if (isAuthenticated && user) navigate(`/dashboard/${user.role}`, { replace: true });
  }, [isAuthenticated, user, navigate]);

  if (isAuthenticated && user) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError(t('publicPages.login.fillFields'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      const u = await login(email, password);
      navigate(`/dashboard/${u.role}`, { replace: true });
    } catch (err: any) {
      const rawMsg = err?.response?.data?.message || err?.message || '';
      if (err?.response?.status === 401 || /invalid credentials/i.test(String(rawMsg))) {
        setError(t('publicPages.login.invalidCredentials'));
      } else {
        setError(rawMsg || t('publicPages.login.failed'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const missingProfileFields = role === 'patient'
      ? !dob || !gender.trim()
      : !specialty.trim() || !facilityName.trim();
    if (!email.trim() || !password.trim() || !confirmPassword.trim() || !fullName.trim() || missingProfileFields) {
      setError(t('publicPages.login.fillFields'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('publicPages.login.passwordMismatch'));
      return;
    }
    if (password.length < 6) {
      setError(t('publicPages.login.passwordTooShort'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      await authApi.register({
        email: email.trim(),
        password,
        role,
        fullName: fullName.trim(),
        ...(role === 'patient'
          ? { dob, gender: gender.trim() }
          : { specialty: specialty.trim(), facilityName: facilityName.trim() }),
      });
      const u = await login(email.trim(), password);
      navigate(`/dashboard/${u.role}`, { replace: true });
    } catch (err: any) {
      setError(authErrorMessage(err, t('publicPages.login.registerFailed')));
    } finally {
      setLoading(false);
    }
  };

  const openLoginTab = () => {
    setError('');
    setActiveTab('login');
  };

  const openRegisterTab = () => {
    if (activeTab === 'register') return;
    setError('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setFullName('');
    setRole('patient');
    setDob('');
    setGender('');
    setSpecialty('');
    setFacilityName('');
    setActiveTab('register');
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setError('');
    setLoading(true);
    try {
      const u = await loginDemo(demoEmail);
      navigate(`/dashboard/${u.role}`, { replace: true });
    } catch {
      setError(t('publicPages.login.demoFailed'));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#f4f7fa]">
      {/* ── Left Radiant Clinical Teal-Sky Showcase ── */}
      <div className="hidden lg:flex lg:w-[48%] bg-[#0f766e] relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:24px_24px]" />

        <div className="relative z-10 flex flex-col justify-between p-12 xl:p-16 text-white w-full">
          <Link to="/" className="inline-flex items-center gap-3 w-fit">
            <span className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center">
              <HeartPulse className="w-5 h-5 text-white" />
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight text-white">
              Health<span className="text-teal-100">Sphere</span>
            </span>
          </Link>

          <div className="max-w-md space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 backdrop-blur-sm px-3.5 py-1 text-xs font-semibold text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
              {t('landing.eyebrow')}
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white">
              {t('landing.titleStart')}<br />
              <span className="text-teal-100">{t('landing.titleEmphasis')}</span>
            </h1>

            <p className="text-teal-50 text-base leading-relaxed">
              {t('publicPages.login.brandDescription')}
            </p>

            <div className="space-y-3 pt-1">
              {[
                { icon: CheckCircle, text: t('publicPages.login.feature1') },
                { icon: Activity, text: t('publicPages.login.feature2') },
                { icon: ShieldCheck, text: t('publicPages.login.feature3') },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm px-4 py-3">
                  <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <item.icon className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-sm font-medium text-white">{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-teal-100/90 pt-6 border-t border-white/20">
            <span>Encrypted End-to-End · Patient-Controlled Consent</span>
            <span className="font-mono font-semibold text-white">v2.0 Clinical</span>
          </div>
        </div>
      </div>

      {/* ── Right Auth Workspace ── */}
      <div className="w-full lg:w-[52%] flex flex-col min-h-screen px-4 sm:px-8 py-4 sm:py-6 overflow-y-auto bg-luminous-mesh">
        <div className="flex items-center justify-between lg:justify-end gap-3 mb-3 shrink-0 relative z-40">
          <Link to="/" className="lg:hidden inline-flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#0f766e] flex items-center justify-center shadow-sm">
              <HeartPulse className="w-4 h-4 text-white" />
            </span>
            <span className="font-display text-base font-extrabold text-slate-900">
              Health<span className="text-teal-600">Sphere</span>
            </span>
          </Link>
          <LanguageSwitcher />
        </div>

        <div className="flex-1 flex items-center justify-center py-2">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/85 bg-white p-6 sm:p-7 shadow-elevated">
            {/* Segmented Tab Switcher */}
            <div className="flex bg-slate-100 rounded-xl p-1 mb-5">
              <button
                type="button"
                onClick={openLoginTab}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-150 ${
                  activeTab === 'login' ? 'bg-white text-ink-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {t('publicPages.login.signIn')}
              </button>
              <button
                type="button"
                onClick={openRegisterTab}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-150 ${
                  activeTab === 'register' ? 'bg-white text-ink-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {t('publicPages.login.createAccount')}
              </button>
            </div>

            <h2 className="font-display text-2xl font-bold text-ink-950 mb-1">
              {activeTab === 'login' ? t('publicPages.login.welcome') : t('publicPages.login.getStarted')}
            </h2>
            <p className="text-sm text-slate-500 mb-5">
              {activeTab === 'login'
                ? t('publicPages.login.signInDescription')
                : t('publicPages.login.createDescription')}
            </p>

            {error && (
              <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-3.5 py-2.5 rounded-xl mb-4">
                {error}
              </div>
            )}

            <form onSubmit={activeTab === 'login' ? handleLogin : handleRegister} className="space-y-3.5">
              {activeTab === 'register' && (
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">{t('publicPages.login.fullName')}</label>
                    <input
                      type="text"
                      autoComplete="name"
                      className="input-field"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>

                  <div>
                    <label id="register-role-label" className="block text-xs font-semibold text-slate-700 mb-1">{t('publicPages.login.role')}</label>
                    <SelectField
                      labelId="register-role-label"
                      value={role}
                      onChange={(value) => setRole(value as 'patient' | 'clinician')}
                      options={[
                        { value: 'patient', label: t('roles.patient') },
                        { value: 'clinician', label: t('roles.clinician') },
                      ]}
                    />
                  </div>

                  {role === 'patient' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label id="register-gender-label" className="block text-xs font-semibold text-slate-700 mb-1">{t('publicPages.login.gender')}</label>
                        <SelectField
                          labelId="register-gender-label"
                          value={gender}
                          placeholder={t('publicPages.login.selectGender')}
                          onChange={setGender}
                          options={[
                            { value: 'Male', label: t('publicPages.login.male') },
                            { value: 'Female', label: t('publicPages.login.female') },
                          ]}
                        />
                      </div>
                      <div>
                        <label id="register-dob-label" className="block text-xs font-semibold text-slate-700 mb-1">{t('publicPages.login.dob')}</label>
                        <DatePickerField labelId="register-dob-label" value={dob} onChange={setDob} />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">{t('publicPages.login.specialty')}</label>
                        <input
                          type="text"
                          className="input-field"
                          value={specialty}
                          onChange={(e) => setSpecialty(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">{t('publicPages.login.facilityName')}</label>
                        <input
                          type="text"
                          className="input-field"
                          value={facilityName}
                          onChange={(e) => setFacilityName(e.target.value)}
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t('publicPages.login.email')}</label>
                <div className="relative">
                  <Mail className="absolute start-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    key={activeTab}
                    autoComplete={activeTab === 'register' ? 'off' : 'username'}
                    type="email"
                    className="input-field !ps-10"
                    placeholder={t('publicPages.login.emailPlaceholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t('publicPages.login.password')}</label>
                <div className="relative">
                  <Lock className="absolute start-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    key={activeTab}
                    autoComplete={activeTab === 'register' ? 'new-password' : 'current-password'}
                    type={showPw ? 'text' : 'password'}
                    className="input-field !ps-10 !pe-11"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    aria-label={showPw ? t('publicPages.login.hidePassword') : t('publicPages.login.showPassword')}
                    title={showPw ? t('publicPages.login.hidePassword') : t('publicPages.login.showPassword')}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {activeTab === 'login' && (
                <div className="text-end">
                  <Link to="/forgot-password" className="text-xs font-semibold text-teal-700 hover:text-teal-800 hover:underline">
                    {t('passwordReset.forgotLink')}
                  </Link>
                </div>
              )}

              {activeTab === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{t('publicPages.login.confirmPassword')}</label>
                  <div className="relative">
                    <Lock className="absolute start-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="input-field !ps-10 !pe-11"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw(!showConfirmPw)}
                      aria-label={showConfirmPw ? t('publicPages.login.hidePassword') : t('publicPages.login.showPassword')}
                      title={showConfirmPw ? t('publicPages.login.hidePassword') : t('publicPages.login.showPassword')}
                      className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    >
                      {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full !py-2.5"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/30 border-t-white" />
                    <span>{t('publicPages.login.pleaseWait')}</span>
                  </>
                ) : (
                  <>
                    {activeTab === 'login' ? t('publicPages.login.signIn') : t('publicPages.login.createAccount')}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-[11px] font-medium uppercase tracking-wider">
                <span className="bg-white px-3 text-slate-400">{t('publicPages.login.demoPrompt')}</span>
              </div>
            </div>

            {/* 1-Click Demo Portals */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3.5">
              {[
                { email: 'patient@demo.com', label: t('roles.patient'), icon: User },
                { email: 'clinician@demo.com', label: t('roles.clinician'), icon: Stethoscope },
                { email: 'admin@demo.com', label: t('roles.admin'), icon: Shield },
              ].map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => handleDemoLogin(demo.email)}
                  disabled={loading}
                  className="group flex flex-col items-center gap-1.5 p-2.5 rounded-xl border border-slate-200/90 bg-slate-50/50 hover:border-teal-600/40 hover:bg-teal-50/60 transition-all disabled:opacity-50"
                >
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center group-hover:border-teal-600/30 transition-colors">
                    <demo.icon className="w-4 h-4 text-teal-700" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700 group-hover:text-ink-900">{demo.label}</span>
                </button>
              ))}
            </div>

            <p className="text-xs text-slate-500 text-center">
              {t('publicPages.login.demoPasswordLabel')}{' '}
              <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-teal-800 font-medium">demo123</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
