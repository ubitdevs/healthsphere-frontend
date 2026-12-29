import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import { useAuth } from '../../contexts/AuthContext';
import { cliniciansApi, appointmentsApi } from '../../api/endpoints';
import { Users, Activity, Brain, Clock, TrendingDown, Calendar, CheckCircle, XCircle, DollarSign } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { useTranslation } from 'react-i18next';
import ErrorBoundary from '../../components/ErrorBoundary';
import { formatEnumLabel, stripDoctorPrefix } from '../../utils/formatters';

export default function ClinicianDashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const clinicianId = user?.clinician?.id;
  const [kpis, setKpis] = useState<any>(null);
  const [earnings, setEarnings] = useState<any>(null);
  const [currency, setCurrency] = useState('PKR');
  const [monthly, setMonthly] = useState<any[]>([]);
  const [pendingAppointments, setPendingAppointments] = useState(0);
  const [recentAppointments, setRecentAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      if (!clinicianId) {
        setError(t('pages.clinicianDashboard.loadError'));
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [kpiRes, analyticsRes, pendingRes, appointmentsRes] = await Promise.all([
          cliniciansApi.analyticsKpis(clinicianId),
          cliniciansApi.analytics(clinicianId),
          appointmentsApi.pendingCount(),
          appointmentsApi.list(),
        ]);
        setKpis(kpiRes.data);
        setMonthly(analyticsRes.data?.monthly || []);
        setEarnings(analyticsRes.data?.earnings || null);
        if (analyticsRes.data?.currency) setCurrency(analyticsRes.data.currency);
        setPendingAppointments(Number(pendingRes.data?.count || 0));
        const items = Array.isArray(appointmentsRes.data) ? appointmentsRes.data : appointmentsRes.data?.data || appointmentsRes.data?.items || [];
        setRecentAppointments(items.slice(0, 5));
      } catch {
        setError(t('pages.clinicianDashboard.loadError'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [clinicianId, t]);

  if (loading) {
    return (
      <DashboardLayout role="clinician">
        <LoadingSkeleton variant="analytics" />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="clinician">
      <div className="space-y-6">
        <DashboardPageHero
          title={t('pages.clinicianDashboard.title')}
          subtitle={t('pages.clinicianDashboard.description', {
            name: stripDoctorPrefix(user?.clinician?.fullName) || user?.email,
          })}
        />

        {error && (
          <div className="bg-red-50 text-red-700 text-sm rounded-xl px-4 py-3">{error}</div>
        )}

        {/* KPI cards — 2 balanced rows of 3 generous cards on desktop */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { label: 'Pending Appointments', value: pendingAppointments, unit: '', icon: Calendar, color: 'text-amber-700 bg-amber-50 border-amber-200/70' },
            { label: 'Net Earnings', value: earnings ? `${currency} ${Number(earnings.netEarnings || 0).toLocaleString()}` : '—', unit: '', icon: DollarSign, color: 'text-emerald-700 bg-emerald-50 border-emerald-200/70' },
            { label: t('pages.analytics.avgTimeToDiagnosis'), value: kpis?.avgTimeToDx?.value, unit: kpis?.avgTimeToDx?.unit, icon: Clock, color: 'text-teal-700 bg-teal-50 border-teal-600/15' },
            { label: t('pages.analytics.redundantTestsReduced'), value: kpis?.redundantTestsReduced?.value, unit: kpis?.redundantTestsReduced?.unit, icon: TrendingDown, color: 'text-teal-700 bg-teal-50 border-teal-600/15' },
            { label: t('pages.analytics.monthlyPatientVolume'), value: kpis?.monthlyPatientVolume?.value, unit: kpis?.monthlyPatientVolume?.unit, icon: Users, color: 'text-sky-700 bg-sky-50 border-sky-200/70' },
            { label: t('pages.analytics.aiAssistedDiagnoses'), value: kpis?.aiAssistedDiagnoses?.value, unit: kpis?.aiAssistedDiagnoses?.unit, icon: Brain, color: 'text-indigo-700 bg-indigo-50 border-indigo-200/70' },
          ].map((kpi, i) => {
            const unitText = kpi.unit ? (kpi.unit === '%' ? '%' : ` ${kpi.unit}`) : '';
            return (
              <div key={i} className="card !p-5 min-w-0">
                <div className="flex items-start justify-between gap-3 min-w-0">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-500 leading-snug">{kpi.label}</div>
                    <div className="mt-2 font-display text-2xl font-extrabold text-ink-950 whitespace-nowrap tabular-metric">
                      {kpi.value ?? '—'}{unitText}
                    </div>
                  </div>
                  <div className={`w-10 h-10 ${kpi.color} border rounded-xl flex items-center justify-center shrink-0`}>
                    <kpi.icon className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <ErrorBoundary level="widget">
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Patient Volume & Diagnoses */}
          <div className="card">
            <h2 className="font-display text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-600" /> {t('pages.analytics.patientVolumeDiagnoses')}
            </h2>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="patients" stroke="#0d9488" strokeWidth={2.2} dot={{ r: 4 }} isAnimationActive={false} name={t('coverage.analytics.patients')} />
                <Line type="monotone" dataKey="diagnoses" stroke="#0284c7" strokeWidth={2.2} dot={{ r: 4 }} isAnimationActive={false} name={t('coverage.analytics.diagnoses')} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Average Time to Diagnosis */}
          <div className="card">
            <h2 className="font-display text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-600" /> {t('pages.analytics.avgTimeToDiagnosis')}
            </h2>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="avgTimeToDx" stroke="#10b981" strokeWidth={2.2} dot={{ r: 4 }} isAnimationActive={false} name={t('coverage.analytics.daysToDiagnosis')} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        </ErrorBoundary>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-teal-600" /> Recent Appointment Requests
            </h2>
            <Link to="/dashboard/clinician/appointments" className="text-xs font-semibold text-teal-700 hover:underline">View all</Link>
          </div>
          <div className="space-y-2.5">
            {recentAppointments.map((apt: any) => (
              <div key={apt.id} className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 hover:border-teal-500/25 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-500/20 flex items-center justify-center text-teal-800 font-bold text-xs shrink-0">
                    {(apt.patient?.fullName || 'P')[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{apt.patient?.fullName || 'Patient'}</div>
                    <div className="text-xs text-slate-500 truncate">{apt.reason || 'Appointment'} · {new Date(apt.scheduledAt).toLocaleString()}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${apt.status === 'requested' ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-500/20' : apt.status === 'confirmed' ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/20' : apt.status === 'cancelled' ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-500/20' : 'bg-sky-50 text-sky-700 ring-1 ring-sky-500/20'}`}>{formatEnumLabel(apt.status)}</span>
                  {apt.status === 'requested' && <CheckCircle className="w-4 h-4 text-emerald-600" />}
                  {apt.status === 'cancelled' && <XCircle className="w-4 h-4 text-rose-500" />}
                </div>
              </div>
            ))}
            {recentAppointments.length === 0 && <p className="text-sm text-slate-500 text-center py-6">No appointments yet.</p>}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
