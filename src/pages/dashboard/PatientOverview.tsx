import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';
import { appointmentsApi, patientsApi, vitalsApi } from '../../api/endpoints';
import {
  Activity, AlertTriangle, Calendar, Brain, ChevronRight, ArrowUpRight,
  Clock, Pill, TrendingDown, TrendingUp, Minus, HeartPulse, Plus, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useTranslation } from 'react-i18next';
import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { dedupeInsights, stripMarkdown } from '../../utils/formatters';

function extractItems(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

export default function PatientOverview() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const patientId = user?.patient?.id;
  const [patient, setPatient] = useState<any>(null);
  const [insights, setInsights] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [labResults, setLabResults] = useState<any[]>([]);
  const [vitals, setVitals] = useState<any[]>([]);
  const [showLogVital, setShowLogVital] = useState(false);
  const [savingVital, setSavingVital] = useState(false);
  const [vitalForm, setVitalForm] = useState({ systolic: '', diastolic: '', heartRate: '', glucose: '', spo2: '', weightKg: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!patientId) {
        setError(t('errors.sectionTitle'));
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const [patientRes, insightsRes, appointmentsRes, labsRes, vitalsRes] = await Promise.all([
          patientsApi.get(patientId),
          patientsApi.insights(patientId),
          appointmentsApi.list(),
          patientsApi.labResults(patientId, { limit: 100 }),
          vitalsApi.list(patientId, { limit: 10 }),
        ]);
        setPatient(patientRes.data);
        setInsights(extractItems(insightsRes.data));
        setAppointments(
          extractItems(appointmentsRes.data).filter(
            (apt) => !apt.patientId || apt.patientId === patientId,
          ),
        );
        setLabResults(extractItems(labsRes.data));
        setVitals(extractItems(vitalsRes.data));
      } catch (err) {
        setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [patientId, reloadKey, t]);

  const handleLogVital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) return;
    setSavingVital(true);
    try {
      const payload: any = {};
      if (vitalForm.systolic) payload.systolic = Number(vitalForm.systolic);
      if (vitalForm.diastolic) payload.diastolic = Number(vitalForm.diastolic);
      if (vitalForm.heartRate) payload.heartRate = Number(vitalForm.heartRate);
      if (vitalForm.glucose) payload.glucose = Number(vitalForm.glucose);
      if (vitalForm.spo2) payload.spo2 = Number(vitalForm.spo2);
      if (vitalForm.weightKg) payload.weightKg = Number(vitalForm.weightKg);
      const res = await vitalsApi.create(patientId, payload);
      setVitals((prev) => [res.data, ...prev]);
      setVitalForm({ systolic: '', diastolic: '', heartRate: '', glucose: '', spo2: '', weightKg: '' });
      setShowLogVital(false);
      toast.success('Vitals logged!');
    } catch {
      toast.error('Please enter at least one valid measurement.');
    } finally {
      setSavingVital(false);
    }
  };

  const conditions: string[] = patient?.chronicConditions || [];
  const allergies: string[] = patient?.allergies || [];
  const medications: string[] = patient?.medications || [];
  const confirmedAppointments = appointments.filter((apt) => apt.status === 'confirmed').length;
  const displayName = user?.patient?.fullName || patient?.fullName || '';
  const uniqueInsights = dedupeInsights(insights);
  const previewInsights = uniqueInsights.slice(0, 4);

  const bpTrend = (() => {
    const points = new Map<string, any>();
    labResults
      .filter((lab) => lab.testName === 'Systolic Blood Pressure' || lab.testName === 'Diastolic Blood Pressure')
      .sort((a, b) => new Date(a.testDate).getTime() - new Date(b.testDate).getTime())
      .forEach((lab) => {
        const date = new Date(lab.testDate);
        const key = date.toISOString().slice(0, 10);
        const point = points.get(key) || {
          date: `${t(`coverage.admin.months.${date.getMonth()}`)} ${date.getDate()}`,
        };
        if (lab.testName === 'Systolic Blood Pressure') point.Systolic = Number(lab.value);
        else point.Diastolic = Number(lab.value);
        points.set(key, point);
      });
    return Array.from(points.values());
  })();

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.35 } }),
  };

  if (loading) {
    return (
      <DashboardLayout role="patient">
        <LoadingSkeleton variant="dashboard" />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="patient">
      <div className="w-full space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl flex items-center justify-between gap-3">
            <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {error}</span>
            <button onClick={() => setReloadKey((key) => key + 1)} className="text-xs underline">{t('common.tryAgain')}</button>
          </div>
        )}

        {/* ── Luminous Pearl-Viridian Wellness Hero ── */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-surface"
        >
          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-[#0f766e] flex items-center justify-center font-display text-xl font-bold text-white shrink-0">
                {displayName?.[0]?.toUpperCase() || 'P'}
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-2xl sm:text-[1.8rem] font-extrabold text-slate-900 tracking-tight">
                  {t('pages.patientOverview.welcome', { name: displayName.split(' ')[0] })}
                </h1>
                <p className="mt-1 text-sm text-slate-600">{t('pages.patientOverview.description')}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {patient?.dob && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 border border-slate-200/80 text-xs font-medium text-slate-700 shadow-sm">
                      <Clock className="w-3 h-3 text-teal-600" /> {t('coverage.clinicianExtras.dob')}{' '}
                      {new Date(patient.dob).toLocaleDateString(i18n.language.startsWith('ur') ? 'ur-PK' : 'en-US')}
                    </span>
                  )}
                  {patient?.gender && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 border border-slate-200/80 text-xs font-medium text-slate-700 shadow-sm">
                      {patient.gender}
                    </span>
                  )}
                  {patient?.bloodType && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs font-mono font-semibold text-rose-700">
                      <HeartPulse className="w-3 h-3" /> {patient.bloodType}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {bpTrend.length > 0 && (
                <div className="hidden sm:flex items-center gap-2.5 rounded-2xl bg-white/90 border border-teal-500/20 px-4 py-2 shadow-sm">
                  <Activity className="w-4 h-4 text-teal-600" />
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Latest BP</div>
                    <div className="font-mono text-sm font-bold text-slate-900 tabular-metric">
                      {bpTrend[bpTrend.length - 1]?.Systolic}/{bpTrend[bpTrend.length - 1]?.Diastolic} <span className="text-[11px] font-normal text-slate-500">mmHg</span>
                    </div>
                  </div>
                </div>
              )}
              <Link to="/dashboard/patient/find-doctor" className="btn-primary text-xs !px-4 !py-2.5">
                Find a Doctor
              </Link>
              <Link to="/dashboard/patient/appointments" className="btn-secondary text-xs !px-4 !py-2.5">
                {t('pages.patientOverview.bookAppointment')}
              </Link>
            </div>
          </div>
        </motion.div>

        {/* ── Precision KPI Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: t('pages.patientOverview.conditions'), value: conditions.length, icon: Activity, color: 'text-amber-700 bg-amber-50 border-amber-200/70', link: null },
            { label: t('pages.patientOverview.allergies'), value: allergies.length, icon: AlertTriangle, color: 'text-rose-700 bg-rose-50 border-rose-200/70', link: null },
            { label: t('pages.patientOverview.appointments'), value: confirmedAppointments, icon: Calendar, color: 'text-teal-700 bg-teal-50 border-teal-600/15', link: '/dashboard/patient/appointments' },
            { label: t('pages.patientOverview.aiInsights'), value: uniqueInsights.length, icon: Brain, color: 'text-indigo-700 bg-indigo-50 border-indigo-200/70', link: '/dashboard/patient/insights' },
          ].map((stat, i) => {
            const inner = (
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-slate-500 flex items-center gap-1">
                    {stat.label} {stat.link && <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />}
                  </div>
                  <div className="mt-2 font-display text-3xl font-extrabold text-ink-950 tabular-metric">
                    {stat.value}
                  </div>
                </div>
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${stat.color}`}>
                  <stat.icon className="w-4 h-4" />
                </div>
              </div>
            );
            return (
              <motion.div
                key={i}
                custom={i}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className={stat.link ? 'card-interactive !p-5' : 'card !p-5'}
              >
                {stat.link ? <Link to={stat.link} className="block">{inner}</Link> : inner}
              </motion.div>
            );
          })}
        </div>

        {/* ── Chart + Insights ── */}
        <div className="grid lg:grid-cols-3 gap-6">
          <ErrorBoundary level="widget" className="lg:col-span-2 min-w-0">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="card h-full">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 min-w-0">
                <Activity className="w-5 h-5 text-teal-600 shrink-0" />
                <h2 className="font-display font-bold text-slate-900 text-base leading-snug whitespace-nowrap">
                  {t('pages.patientOverview.bpTrend').replace(/\s*\(12 months\)/i, '')}
                </h2>
                <span className="text-[11px] font-mono font-semibold text-teal-800 bg-teal-50 border border-teal-600/15 px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                  12m · mmHg
                </span>
              </div>
              <Link to="/dashboard/patient/labs" className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap shrink-0">
                {t('pages.patientOverview.viewLabs')}
              </Link>
            </div>
            {bpTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={270}>
                <AreaChart data={bpTrend} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="sysGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0B6E6E" stopOpacity={0.28} /><stop offset="95%" stopColor="#0B6E6E" stopOpacity={0} /></linearGradient>
                    <linearGradient id="diaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#4F46E5" stopOpacity={0.2} /><stop offset="95%" stopColor="#4F46E5" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis
                    domain={[60, 160]}
                    ticks={[60, 80, 100, 120, 140, 160]}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    width={40}
                  />
                  <Tooltip formatter={(value: any, name: any) => [`${value} mmHg`, name]} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Area type="monotone" dataKey="Systolic" stroke="#0B6E6E" strokeWidth={2.2} fill="url(#sysGrad)" connectNulls isAnimationActive={false} name={t('coverage.patientOverview.systolic')} />
                  <Area type="monotone" dataKey="Diastolic" stroke="#4F46E5" strokeWidth={2.2} fill="url(#diaGrad)" connectNulls isAnimationActive={false} name={t('coverage.patientOverview.diastolic')} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-slate-500 text-center py-20">{t('coverage.labs.empty')}</p>
            )}
          </motion.div>
          </ErrorBoundary>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="card flex flex-col min-w-0">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Brain className="w-5 h-5 text-purple-600" /> {t('pages.patientOverview.aiInsights')}</h2>
              <Link to="/dashboard/patient/insights" className="text-xs font-medium text-teal-600 hover:underline">{t('common.all')} ({uniqueInsights.length})</Link>
            </div>
            <div className="space-y-2.5 flex-1">
              {previewInsights.map((ins) => (
                <Link
                  key={ins.id}
                  to="/dashboard/patient/insights"
                  className="block bg-slate-50 rounded-xl p-3 hover:bg-teal-50 transition-colors border border-transparent hover:border-teal-100"
                >
                  <div className="flex items-start gap-2">
                    {ins.trendDirection === 'down' && ins.severity === 'positive' ? <TrendingDown className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                    : ins.trendDirection === 'up' && ins.severity === 'warning' ? <TrendingUp className="w-4 h-4 text-orange-500 mt-0.5 shrink-0" />
                    : <Minus className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />}
                    <p className="text-xs text-slate-700 leading-relaxed line-clamp-2">{stripMarkdown(ins.insightText)}</p>
                  </div>
                </Link>
              ))}
              {previewInsights.length === 0 && <p className="text-xs text-slate-500 py-4 text-center">{t('coverage.empty.insights')}</p>}
            </div>
            {uniqueInsights.length > previewInsights.length && (
              <Link
                to="/dashboard/patient/insights"
                className="mt-3 pt-3 border-t border-slate-100 text-xs font-medium text-teal-600 hover:text-teal-700 inline-flex items-center justify-center gap-1"
              >
                View all {uniqueInsights.length} insights <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </motion.div>
        </div>

        {/* ── Conditions & Quick Actions ── */}
        <div className="grid sm:grid-cols-2 gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="card">
            <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2"><Activity className="w-5 h-5 text-orange-600" /> {t('pages.patientOverview.conditionsAllergies')}</h2>
            <div className="space-y-3">
              <div>
                <div className="text-xs text-slate-500 mb-1">{t('pages.patientOverview.chronicConditions')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {conditions.map((condition) => (
                    <span key={condition} className="px-2.5 py-1 bg-orange-50 text-orange-700 rounded-full text-xs font-medium">{condition}</span>
                  ))}
                  {conditions.length === 0 && <span className="text-xs text-slate-400">—</span>}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">{t('pages.patientOverview.allergies')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {allergies.map((allergy) => (
                    <span key={allergy} className="px-2.5 py-1 bg-red-50 text-red-700 rounded-full text-xs font-medium">{allergy}</span>
                  ))}
                  {allergies.length === 0 && <span className="text-xs text-slate-400">—</span>}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">{t('pages.patientOverview.activeMedications')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {medications.map((medication) => (
                    <span key={medication} className="px-2.5 py-1 bg-teal-50 text-teal-700 rounded-full text-xs font-medium">{medication}</span>
                  ))}
                  {medications.length === 0 && <span className="text-xs text-slate-400">—</span>}
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="card">
            <h2 className="font-display font-bold text-ink-900 mb-4 flex items-center gap-2">
              <Pill className="w-4 h-4 text-teal-600" /> {t('pages.patientOverview.quickActions')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { label: 'Find & Match Doctor', link: '/dashboard/patient/find-doctor' },
                { label: t('dashboardNav.aiHealthChat'), link: '/dashboard/patient/chat' },
                { label: t('pages.patientOverview.bookAppointment'), link: '/dashboard/patient/appointments' },
                { label: t('pages.patientOverview.logSymptoms'), link: '/dashboard/patient/symptoms' },
                { label: t('pages.patientOverview.generateReport'), link: '/dashboard/patient/reports' },
                { label: t('pages.patientOverview.viewLabTrends'), link: '/dashboard/patient/labs' },
              ].map((action, i) => (
                <Link
                  key={i}
                  to={action.link}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-3 text-xs font-semibold text-slate-700 hover:border-teal-600/35 hover:bg-teal-50/60 hover:text-teal-900 transition-all"
                >
                  <span className="truncate">{action.label}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-700 group-hover:translate-x-0.5 transition-all shrink-0" />
                </Link>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── Live Vitals Log ── */}
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <HeartPulse className="w-5 h-5 text-rose-500" /> Latest Vitals
            </h2>
            <button onClick={() => setShowLogVital(true)} className="btn-secondary text-xs !py-1.5 !px-3 flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Log Vitals
            </button>
          </div>
          {vitals.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Blood Pressure', val: vitals[0].systolic && vitals[0].diastolic ? `${vitals[0].systolic}/${vitals[0].diastolic} mmHg` : '—' },
                { label: 'Heart Rate', val: vitals[0].heartRate ? `${vitals[0].heartRate} bpm` : '—' },
                { label: 'Glucose', val: vitals[0].glucose ? `${vitals[0].glucose} mg/dL` : '—' },
                { label: 'SpO2', val: vitals[0].spo2 ? `${Number(vitals[0].spo2).toFixed(0)}%` : '—' },
                { label: 'Temp', val: vitals[0].tempC ? `${Number(vitals[0].tempC).toFixed(1)} °C` : '—' },
                { label: 'Weight', val: vitals[0].weightKg ? `${Number(vitals[0].weightKg).toFixed(1)} kg` : '—' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-slate-50 p-3">
                  <div className="text-[11px] text-slate-500">{item.label}</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{item.val}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No vitals logged yet.</p>
          )}
        </div>

        {showLogVital && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900">Log Vitals</h3>
                <button onClick={() => setShowLogVital(false)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <form onSubmit={handleLogVital} className="grid grid-cols-2 gap-3">
                <input type="number" placeholder="Systolic (mmHg)" className="input-field" value={vitalForm.systolic} onChange={(e) => setVitalForm({ ...vitalForm, systolic: e.target.value })} />
                <input type="number" placeholder="Diastolic (mmHg)" className="input-field" value={vitalForm.diastolic} onChange={(e) => setVitalForm({ ...vitalForm, diastolic: e.target.value })} />
                <input type="number" placeholder="Heart Rate (bpm)" className="input-field" value={vitalForm.heartRate} onChange={(e) => setVitalForm({ ...vitalForm, heartRate: e.target.value })} />
                <input type="number" step="0.1" placeholder="Glucose (mg/dL)" className="input-field" value={vitalForm.glucose} onChange={(e) => setVitalForm({ ...vitalForm, glucose: e.target.value })} />
                <input type="number" step="0.1" placeholder="SpO2 (%)" className="input-field" value={vitalForm.spo2} onChange={(e) => setVitalForm({ ...vitalForm, spo2: e.target.value })} />
                <input type="number" step="0.1" placeholder="Weight (kg)" className="input-field" value={vitalForm.weightKg} onChange={(e) => setVitalForm({ ...vitalForm, weightKg: e.target.value })} />
                <button type="submit" disabled={savingVital} className="btn-primary col-span-2 disabled:opacity-50">
                  {savingVital ? 'Saving...' : 'Save Vitals'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
