import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import {
  Users, Building, FileText, Brain, Upload, Activity,
  TrendingUp, Shield, Clock, Zap, Calendar,
  PieChart, BarChart3, Server, RefreshCw, DollarSign, Save,
  ArrowUpRight, Stethoscope, Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, BarChart, Bar, PieChart as RPie, Pie, Cell, Legend,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { adminApi } from '../../api/endpoints';
import { formatEnumLabel, stripMarkdown } from '../../utils/formatters';

const chartColors = ['#0d9488', '#0284c7', '#6366f1', '#f59e0b', '#10b981', '#ec4899'];

const healthKeyLabels: Record<string, string> = {
  database: 'Database',
  api: 'API Uptime',
  geminiAi: 'AI Engine (Gemini)',
  ocrPipeline: 'OCR Service',
  biomedicalNer: 'Biomedical NER',
  runtimeMemory: 'Runtime Memory',
};

const activityIcons: Record<string, any> = {
  record: FileText,
  appointment: Calendar,
  insight: Brain,
  document: Upload,
};

const activityColors: Record<string, string> = {
  record: 'text-amber-700 bg-amber-50 border-amber-200/70',
  appointment: 'text-emerald-700 bg-emerald-50 border-emerald-200/70',
  insight: 'text-indigo-700 bg-indigo-50 border-indigo-200/70',
  document: 'text-teal-700 bg-teal-50 border-teal-200/70',
};

export default function AdminDashboard() {
  const { t } = useTranslation();
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [commissionRateInput, setCommissionRateInput] = useState('');
  const [savingRate, setSavingRate] = useState(false);

  const load = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await adminApi.metrics();
      setMetrics(res.data);
      setError('');
      if (res.data?.revenue?.commissionRatePct !== undefined) {
        setCommissionRateInput(String(res.data.revenue.commissionRatePct));
      }
    } catch {
      setError(t('pages.clinicianDashboard.loadError'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSaveCommissionRate = async (e: React.FormEvent) => {
    e.preventDefault();
    const rate = Number(commissionRateInput);
    if (!Number.isFinite(rate) || rate < 0 || rate > 50) {
      toast.error('Commission rate must be between 0% and 50%.');
      return;
    }
    setSavingRate(true);
    try {
      await adminApi.updatePlatformSettings({ commissionRatePct: rate });
      toast.success(`Platform commission rate updated to ${rate}%`);
      await load(true);
    } catch {
      toast.error('Failed to update commission rate.');
    } finally {
      setSavingRate(false);
    }
  };

  useEffect(() => {
    load();
  }, [t]);

  const refresh = () => load(true);

  const monthlyData = metrics?.monthly || [];
  const recordTypeData = (metrics?.recordsByType || []).map((item: any, i: number) => ({
    name: formatEnumLabel(item.recordType),
    value: item._count,
    color: chartColors[i % chartColors.length],
  }));
  const totalTypedRecords = recordTypeData.reduce((acc: number, item: any) => acc + Number(item.value || 0), 0);

  const appointmentStatusData = (metrics?.appointmentsByStatus || []).map((item: any, i: number) => ({
    name: formatEnumLabel(item.status),
    value: item._count,
    color: chartColors[i % chartColors.length],
  }));

  const recentActivity = (() => {
    const seen = new Set<string>();
    return (metrics?.recentActivity || []).filter((act: any) => {
      const sig = `${act.type}::${act.subject}::${String(act.title || '').slice(0, 60)}`;
      if (seen.has(sig)) return false;
      seen.add(sig);
      return true;
    });
  })();

  const revenue = metrics?.revenue;
  const grossVol = Number(revenue?.grossVolume || 0);
  const commissionEarned = Number(revenue?.totalPlatformCommission || 0);
  const clinicianPayouts = Number(revenue?.totalClinicianPayouts || 0);
  const payoutSharePct = grossVol > 0 ? Math.min(100, Math.round((clinicianPayouts / grossVol) * 100)) : 88;

  if (loading) {
    return (
      <DashboardLayout role="admin">
        <LoadingSkeleton variant="analytics" />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        {/* Executive Header */}
        <DashboardPageHero
          title={t('pages.admin.title')}
          subtitle={t('pages.admin.description')}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/dashboard/admin/commissions" className="btn-secondary text-xs !px-3.5 !py-2">
                <DollarSign className="w-3.5 h-3.5 text-teal-600" /> Commission Ledger
              </Link>
              <Link to="/dashboard/admin/contact-messages" className="btn-secondary text-xs !px-3.5 !py-2">
                <Mail className="w-3.5 h-3.5 text-sky-600" /> Inquiries ({metrics?.totalContactMessages ?? 0})
              </Link>
              <button
                type="button"
                onClick={refresh}
                disabled={refreshing}
                className="btn-primary text-xs !px-4 !py-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> {t('common.refresh')}
              </button>
            </div>
          }
        />

        {error && (
          <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        {/* ── 4 Flagship Executive KPI Showcase Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              label: t('coverage.admin.kpiOne.0'),
              value: metrics?.totalPatients ?? '—',
              sub: `${metrics?.totalUsers ?? 0} total platform accounts`,
              icon: Users,
              accent: 'from-teal-50/80 via-white to-white',
              iconBg: 'bg-teal-600 text-white shadow-teal-600/25',
              to: '/dashboard/admin/patients',
            },
            {
              label: t('coverage.admin.kpiOne.1'),
              value: metrics?.totalClinicians ?? '—',
              sub: `${metrics?.totalFacilities ?? 0} connected facilities`,
              icon: Stethoscope,
              accent: 'from-sky-50/80 via-white to-white',
              iconBg: 'bg-sky-600 text-white shadow-sky-600/25',
              to: '/dashboard/admin/clinicians',
            },
            {
              label: t('coverage.admin.kpiOne.3'),
              value: metrics?.totalRecords ?? '—',
              sub: `${metrics?.ocrCompleted ?? 0}/${metrics?.totalDocuments ?? 0} OCR digitized`,
              icon: FileText,
              accent: 'from-indigo-50/70 via-white to-white',
              iconBg: 'bg-indigo-600 text-white shadow-indigo-600/25',
              to: '/dashboard/admin/medical-records',
            },
            {
              label: 'Gross Consultation Volume',
              value: revenue ? `${revenue.currency} ${grossVol.toLocaleString()}` : '—',
              sub: revenue ? `${revenue.commissionRatePct}% platform commission rate` : 'Live billing telemetry',
              icon: DollarSign,
              accent: 'from-emerald-50/80 via-white to-white',
              iconBg: 'bg-emerald-600 text-white shadow-emerald-600/25',
              to: '/dashboard/admin/commissions',
            },
          ].map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-surface hover:shadow-elevated hover:border-slate-300 transition-all flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3">
                <span className={`w-10 h-10 rounded-xl ${item.iconBg} shadow-sm flex items-center justify-center shrink-0`}>
                  <item.icon className="w-5 h-5" />
                </span>
                <span className="w-7 h-7 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-slate-400 group-hover:text-teal-700 group-hover:border-teal-400/40 transition-colors">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="mt-4">
                <div className="text-xs font-semibold text-slate-500">{item.label}</div>
                <div className="mt-1 font-display text-2xl sm:text-[1.75rem] font-extrabold text-slate-900 tabular-metric leading-tight">
                  {item.value}
                </div>
                <div className="mt-1.5 text-xs text-slate-500">{item.sub}</div>
              </div>
            </Link>
          ))}
        </div>

        {/* ── Unified Operational Telemetry Strip ── */}
        <div className="card !p-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            {[
              { label: t('dashboardNav.users'), value: metrics?.totalUsers ?? '—', icon: Shield, to: '/dashboard/admin/users' },
              { label: t('coverage.admin.kpiOne.2'), value: metrics?.totalFacilities ?? '—', icon: Building, to: '/dashboard/admin/facilities' },
              { label: t('coverage.admin.kpiTwo.0'), value: metrics?.totalLabs ?? '—', icon: BarChart3, to: '/dashboard/admin/lab-results' },
              { label: t('coverage.admin.kpiOne.4'), value: metrics?.totalInsights ?? '—', icon: Brain, to: '/dashboard/admin/insights' },
              { label: t('coverage.admin.kpiTwo.2'), value: metrics?.totalAppointments ?? '—', icon: Calendar, to: '/dashboard/admin/appointments' },
              { label: 'AI Sessions', value: metrics?.totalChatSessions ?? '—', icon: Zap, to: '/dashboard/admin/chat-sessions' },
            ].map((stat) => (
              <Link
                key={stat.label}
                to={stat.to}
                className="group flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-teal-50/50 transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-white flex items-center justify-center text-slate-500 group-hover:text-teal-700 transition-colors shrink-0">
                  <stat.icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-lg font-extrabold text-slate-900 tabular-metric leading-none">
                    {stat.value}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 truncate mt-1">{stat.label}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* ── Platform Revenue & Commission Engine ── */}
        {revenue && (
          <div className="card space-y-5">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-500/20 flex items-center justify-center shrink-0">
                  <DollarSign className="w-5 h-5 text-teal-700" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-slate-900">Platform Revenue & Commission Engine</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Real-time consultation gross volume, platform commission earned, and clinician settlement payouts.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveCommissionRate} className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
                <label htmlFor="global-commission-rate" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                  Global Rate %:
                </label>
                <input
                  id="global-commission-rate"
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={commissionRateInput}
                  onChange={(e) => setCommissionRateInput(e.target.value)}
                  className="w-16 px-2.5 py-1.5 text-sm font-mono font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
                <button
                  type="submit"
                  disabled={savingRate}
                  className="btn-primary text-xs !py-1.5 !px-3 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" /> {savingRate ? 'Saving...' : 'Update'}
                </button>
                <Link to="/dashboard/admin/commissions" className="btn-secondary text-xs !py-1.5 !px-3 whitespace-nowrap">
                  View Ledger
                </Link>
              </form>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70">
                <div className="text-xs font-medium text-slate-500">Gross Consultation Volume</div>
                <div className="font-display text-xl font-extrabold text-slate-900 mt-1 tabular-metric">
                  {revenue.currency} {grossVol.toLocaleString()}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-teal-50/75 border border-teal-500/20">
                <div className="text-xs font-medium text-teal-800">Platform Commission ({revenue.commissionRatePct}%)</div>
                <div className="font-display text-xl font-extrabold text-teal-900 mt-1 tabular-metric">
                  {revenue.currency} {commissionEarned.toLocaleString()}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50/75 border border-amber-500/20">
                <div className="text-xs font-medium text-amber-800">Pending Commission</div>
                <div className="font-display text-xl font-extrabold text-amber-900 mt-1 tabular-metric">
                  {revenue.currency} {Number(revenue.pendingCommission || 0).toLocaleString()}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50/75 border border-emerald-500/20">
                <div className="text-xs font-medium text-emerald-800">Clinician Payouts</div>
                <div className="font-display text-xl font-extrabold text-emerald-900 mt-1 tabular-metric">
                  {revenue.currency} {clinicianPayouts.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Visual Settlement Split Bar */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                <span>Settlement Split · Clinician Payouts ({payoutSharePct}%)</span>
                <span>Platform Share ({100 - payoutSharePct}%)</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-teal-100 overflow-hidden flex">
                <div
                  className="h-full bg-teal-600 rounded-full transition-all duration-500"
                  style={{ width: `${payoutSharePct}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ── Analytics Row ── */}
        <ErrorBoundary level="widget">
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Platform Growth */}
            <div className="lg:col-span-7 card">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="font-display font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-teal-600" /> {t('coverage.admin.platformGrowth')}
                </h2>
                <span className="text-xs text-slate-400 font-medium">6-month window</span>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={monthlyData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminPatientsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="adminRecordsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284c7" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 25px -10px rgba(15,23,42,0.15)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                  <Area type="monotone" dataKey="patients" stroke="#0d9488" fill="url(#adminPatientsGrad)" strokeWidth={2.2} isAnimationActive={false} name={t('coverage.admin.patients')} />
                  <Area type="monotone" dataKey="records" stroke="#0284c7" fill="url(#adminRecordsGrad)" strokeWidth={2.2} isAnimationActive={false} name={t('coverage.admin.records')} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Record Type Distribution with centered Donut Metric */}
            <div className="lg:col-span-5 card flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="font-display font-bold text-slate-900 flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-teal-600" /> {t('coverage.admin.recordsByType')}
                </h2>
                <span className="badge-teal">{totalTypedRecords} total</span>
              </div>
              <div className="flex flex-col items-stretch gap-5">
                <div className="relative w-full h-[200px] min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <RPie>
                      <Pie
                        data={recordTypeData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius="92%"
                        innerRadius="66%"
                        paddingAngle={2}
                        isAnimationActive={false}
                      >
                        {recordTypeData.map((d: any, i: number) => <Cell key={i} fill={d.color} />)}
                      </Pie>
                      <Tooltip />
                    </RPie>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-2xl font-extrabold text-slate-900 tabular-metric">{totalTypedRecords}</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Records</span>
                  </div>
                </div>
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-x-6 gap-y-3">
                  {recordTypeData.map((d: any, i: number) => {
                    const pct = totalTypedRecords > 0 ? Math.round((d.value / totalTypedRecords) * 100) : 0;
                    return (
                      <div key={i} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                            <span className="text-slate-700 font-medium whitespace-nowrap truncate">{d.name}</span>
                          </div>
                          <span className="font-mono font-semibold text-slate-900 shrink-0 tabular-metric">{d.value}</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: d.color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </ErrorBoundary>

        {/* ── Operations Row: Appointments, Live System Health, Live Activity ── */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Appointments */}
          <div className="card">
            <h2 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-teal-600" /> {t('coverage.admin.appointments')}
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={appointmentStatusData} layout="vertical" margin={{ top: 4, right: 18, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={82} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={20} isAnimationActive={false}>
                  {appointmentStatusData.map((d: any, i: number) => <Cell key={i} fill={d.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Live System Health */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-slate-900 flex items-center gap-2">
                <Server className="w-4 h-4 text-teal-600" /> {t('coverage.admin.systemHealth')}
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
              </span>
            </div>
            <div className="space-y-2">
              {(metrics?.systemHealth || []).map((item: any, i: number) => {
                const healthy = item.status === 'healthy';
                return (
                  <div
                    key={item.key || i}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50/80 border border-slate-100"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${healthy ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      <span className="text-xs font-semibold text-slate-700 truncate">
                        {healthKeyLabels[item.key] || formatEnumLabel(item.key)}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold whitespace-nowrap ${
                        healthy ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {item.value}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Activity Feed */}
          <div className="card">
            <h2 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-600" /> {t('coverage.admin.recentActivity')}
            </h2>
            <div className="space-y-3 max-h-[250px] overflow-y-auto pe-1">
              {recentActivity.map((act: any) => {
                const Icon = activityIcons[act.type] || Activity;
                return (
                  <div key={act.id} className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50/80 transition-colors">
                    <div className={`w-8 h-8 border ${activityColors[act.type] || 'text-slate-600 bg-slate-50 border-slate-200'} rounded-xl flex items-center justify-center shrink-0 mt-0.5`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-slate-900 line-clamp-2 leading-snug" title={stripMarkdown(act.title)}>
                        {stripMarkdown(act.title)}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                        <span className="truncate font-medium">{act.subject}</span>
                        <span>·</span>
                        <span className="shrink-0 text-slate-400">{new Date(act.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {recentActivity.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-8">No recent activity.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
