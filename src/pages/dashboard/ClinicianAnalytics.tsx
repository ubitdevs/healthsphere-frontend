import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import { useAuth } from '../../contexts/AuthContext';
import { cliniciansApi } from '../../api/endpoints';
import { Activity, TrendingDown, Clock, Zap, DollarSign } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ErrorBoundary from '../../components/ErrorBoundary';
import { useTranslation } from 'react-i18next';

export default function ClinicianAnalytics() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const clinicianId = user?.clinician?.id;
  const [data, setData] = useState<any>(null);
  const [earningsData, setEarningsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      if (!clinicianId) {
        setError('Clinician profile not found.');
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [analyticsRes, earningsRes] = await Promise.all([
          cliniciansApi.analytics(clinicianId),
          cliniciansApi.earnings(clinicianId),
        ]);
        setData(analyticsRes.data);
        setEarningsData(earningsRes.data);
      } catch {
        setError('Unable to load analytics data.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [clinicianId]);

  const kpis = data?.kpis;
  const chartData = data?.monthly || [];
  const currency = earningsData?.currency || data?.currency || 'PKR';
  const summary = earningsData?.summary;
  const ledger = earningsData?.ledger || [];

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
        <DashboardPageHero title={t('pages.analytics.title')} subtitle={t('pages.analytics.description')} />

        {error && (
          <div className="bg-red-50 text-red-700 text-sm rounded-xl px-4 py-3">{error}</div>
        )}

        {/* Clinical KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: t('pages.analytics.avgTimeToDiagnosis'), value: kpis?.avgTimeToDx?.value, unit: kpis?.avgTimeToDx?.unit, trend: kpis?.avgTimeToDx?.trend, lowerIsBetter: true, icon: Clock, color: 'text-green-600 bg-green-50' },
            { label: t('pages.analytics.redundantTestsReduced'), value: kpis?.redundantTestsReduced?.value, unit: kpis?.redundantTestsReduced?.unit, trend: kpis?.redundantTestsReduced?.trend, lowerIsBetter: false, icon: TrendingDown, color: 'text-teal-600 bg-teal-50' },
            { label: t('pages.analytics.monthlyPatientVolume'), value: kpis?.monthlyPatientVolume?.value, unit: kpis?.monthlyPatientVolume?.unit, trend: kpis?.monthlyPatientVolume?.trend, lowerIsBetter: false, icon: Activity, color: 'text-blue-600 bg-blue-50' },
            { label: t('pages.analytics.aiAssistedDiagnoses'), value: kpis?.aiAssistedDiagnoses?.value, unit: kpis?.aiAssistedDiagnoses?.unit, trend: kpis?.aiAssistedDiagnoses?.trend, lowerIsBetter: false, icon: Zap, color: 'text-purple-600 bg-purple-50' },
          ].map((kpi, i) => {
            const unitText = kpi.unit ? (kpi.unit === '%' ? '%' : ` ${kpi.unit}`) : '';
            const isUp = kpi.trend?.startsWith('↑');
            const isDown = kpi.trend?.startsWith('↓');
            const trendGood = kpi.lowerIsBetter ? isDown : isUp;
            const trendColor = !kpi.trend
              ? 'text-slate-400'
              : trendGood
                ? 'text-emerald-600'
                : isDown || isUp
                  ? 'text-amber-600'
                  : 'text-slate-500';
            return (
              <div key={i} className="card !p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
                    <div className="mt-2 font-display text-2xl font-extrabold text-ink-950 tabular-metric">
                      {kpi.value ?? '—'}{unitText}
                    </div>
                  </div>
                  <div className={`w-10 h-10 ${kpi.color} rounded-xl flex items-center justify-center shrink-0`}>
                    <kpi.icon className="w-5 h-5" />
                  </div>
                </div>
                {kpi.trend && (
                  <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-400">vs prior period</span>
                    <span className={`font-semibold whitespace-nowrap ${trendColor}`}>{kpi.trend}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Live Consultation Earnings & Platform Commission */}
        {summary && (
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-surface p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-teal-600" /> Earnings & Platform Commission Ledger
              </h2>
              <span className="text-xs px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 font-semibold">
                Platform Commission Rate: {earningsData?.effectiveCommissionRate}%
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50">
                <div className="text-xs text-slate-500">Gross Completed Revenue</div>
                <div className="text-xl font-bold text-slate-900 mt-0.5">{currency} {Number(summary.grossRevenue || 0).toLocaleString()}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50">
                <div className="text-xs text-amber-700">Platform Commission Deducted</div>
                <div className="text-xl font-bold text-amber-800 mt-0.5">-{currency} {Number(summary.platformCommissionDeducted || 0).toLocaleString()}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50">
                <div className="text-xs text-emerald-700">Net Earnings (Earned + Settled)</div>
                <div className="text-xl font-bold text-emerald-800 mt-0.5">{currency} {Number(summary.netEarnings || 0).toLocaleString()}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-blue-50">
                <div className="text-xs text-blue-700">Pending Net Payout</div>
                <div className="text-xl font-bold text-blue-800 mt-0.5">{currency} {Number(summary.pendingNetPayout || 0).toLocaleString()}</div>
              </div>
            </div>

            {ledger.length > 0 && (
              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-left text-slate-500 uppercase">
                    <tr>
                      <th className="px-3 py-2.5">Ref</th>
                      <th className="px-3 py-2.5">Patient</th>
                      <th className="px-3 py-2.5">Gross Fee</th>
                      <th className="px-3 py-2.5">Commission</th>
                      <th className="px-3 py-2.5">Net Payout</th>
                      <th className="px-3 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledger.slice(0, 10).map((row: any) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 font-mono text-slate-600">{row.appointment?.bookingReference || row.id.slice(0, 8)}</td>
                        <td className="px-3 py-2.5 font-medium text-slate-900">{row.appointment?.patient?.fullName || 'Patient'}</td>
                        <td className="px-3 py-2.5">{row.currency} {Number(row.grossAmount).toLocaleString()}</td>
                        <td className="px-3 py-2.5 text-amber-700">-{row.currency} {Number(row.commissionAmount).toLocaleString()} ({row.commissionRate}%)</td>
                        <td className="px-3 py-2.5 font-semibold text-emerald-700">{row.currency} {Number(row.clinicianPayout).toLocaleString()}</td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            row.status === 'settled' ? 'bg-green-100 text-green-700' :
                            row.status === 'earned' ? 'bg-blue-100 text-blue-700' :
                            row.status === 'voided' ? 'bg-red-100 text-red-700' :
                            'bg-yellow-100 text-yellow-700'
                          }`}>{row.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          <ErrorBoundary level="widget">
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-surface p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">{t('pages.analytics.patientVolumeDiagnoses')}</h2>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="patients" stroke="#0F8B8D" strokeWidth={2} dot={{ r: 4 }} name={t('coverage.analytics.patients')} />
                  <Line type="monotone" dataKey="diagnoses" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} name={t('coverage.analytics.diagnoses')} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ErrorBoundary>

          <ErrorBoundary level="widget">
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-surface p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">{t('pages.analytics.avgTimeToDiagnosis')} (days)</h2>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={[0, 'auto']} />
                  <Tooltip />
                  <Line type="monotone" dataKey="avgTimeToDx" stroke="#10b981" strokeWidth={2} dot={{ r: 4, fill: '#10b981' }} name={t('coverage.analytics.daysToDiagnosis')} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ErrorBoundary>
        </div>
      </div>
    </DashboardLayout>
  );
}
