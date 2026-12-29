import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import SelectField from '../../components/form/SelectField';
import { useAuth } from '../../contexts/AuthContext';
import { patientsApi } from '../../api/endpoints';
import { Activity, Filter, TrendingDown, TrendingUp, Minus, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { useTranslation } from 'react-i18next';
import { evaluateLabAbnormal } from '../../utils/formatters';

export default function PatientLabs() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [labs, setLabs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState('all');
  const [selectedUnitGroup, setSelectedUnitGroup] = useState('');
  const [dateRange, setDateRange] = useState('all');
  const [showAddLab, setShowAddLab] = useState(false);
  const [savingLab, setSavingLab] = useState(false);
  const [labForm, setLabForm] = useState({
    testName: '',
    value: '',
    unit: 'mg/dL',
    referenceRange: '',
    category: 'metabolic',
  });

  const handleAddLab = async (e: React.FormEvent) => {
    e.preventDefault();
    const patientId = user?.patient?.id;
    if (!patientId || !labForm.testName.trim() || !labForm.value) return;
    setSavingLab(true);
    try {
      const res = await patientsApi.createLabResult(patientId, {
        testName: labForm.testName.trim(),
        value: Number(labForm.value),
        unit: labForm.unit.trim(),
        referenceRange: labForm.referenceRange.trim() || '70-100',
        category: labForm.category,
      });
      setLabs((prev) => [res.data, ...prev]);
      setShowAddLab(false);
      setLabForm({ testName: '', value: '', unit: 'mg/dL', referenceRange: '', category: 'metabolic' });
      toast.success('Lab result recorded!');
    } catch {
      toast.error('Failed to add lab result.');
    } finally {
      setSavingLab(false);
    }
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const patientId = user?.patient?.id;
        if (!patientId) {
          setLabs([]);
          return;
        }
        const params: any = {};
        if (dateRange !== 'all') {
          const end = new Date();
          const start = new Date();
          if (dateRange === '3m') start.setMonth(start.getMonth() - 3);
          else if (dateRange === '6m') start.setMonth(start.getMonth() - 6);
          else if (dateRange === '1y') start.setFullYear(start.getFullYear() - 1);
          params.startDate = start.toISOString();
          params.endDate = end.toISOString();
        }

        const res = await patientsApi.labResults(patientId, params);
        const payload = res.data;
        setLabs(Array.isArray(payload) ? payload : payload?.data || payload?.items || []);
      } catch (err) {
        console.error('Failed to load labs:', err);
        setLabs([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.patient?.id, dateRange]);

  // Get unique metrics & unit groups so incompatible units never share one Y-axis
  const metrics = [...new Set(labs.map((l: any) => l.testName))];
  const unitGroups = [...new Set(labs.map((l: any) => l.unit || 'value'))];
  const activeUnit = selectedMetric !== 'all'
    ? (labs.find((l: any) => l.testName === selectedMetric)?.unit || '')
    : (selectedUnitGroup && unitGroups.includes(selectedUnitGroup) ? selectedUnitGroup : unitGroups[0] || '');

  // Filter labs for table
  const filteredLabs = selectedMetric === 'all'
    ? labs
    : labs.filter((l: any) => l.testName === selectedMetric);

  // Metrics plotted on chart share the exact same unit
  const chartMetrics = selectedMetric === 'all'
    ? [...new Set(labs.filter((l: any) => (l.unit || 'value') === activeUnit).map((l: any) => l.testName))]
    : [selectedMetric];

  const chartData = (() => {
    const source = selectedMetric === 'all'
      ? labs.filter((l: any) => (l.unit || 'value') === activeUnit)
      : filteredLabs;
    const dates = [...new Set(source.map((l: any) => l.testDate))].sort(
      (a, b) => new Date(a).getTime() - new Date(b).getTime(),
    );
    return dates.map((d) => {
      const point: any = { date: new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) };
      chartMetrics.forEach((m) => {
        const match = source.find((l: any) => l.testName === m && l.testDate === d);
        if (match) point[m] = Number(match.value);
      });
      return point;
    });
  })();

  const chartColors = ['#0F8B8D', '#6366f1', '#f59e0b', '#ef4444', '#8b5cf6', '#10b981'];

  if (loading) {
    return (
      <DashboardLayout role="patient">
        <LoadingSkeleton variant="analytics" />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="patient">
      <div className="space-y-6">
        <DashboardPageHero
          title={t('pages.labs.title')}
          subtitle={t('pages.labs.description')}
          actions={<div className="flex w-full flex-wrap gap-2">
            <SelectField
              ariaLabel={t('pages.labs.metricFilter')}
              value={selectedMetric}
              onChange={setSelectedMetric}
              containerClassName="w-full sm:w-[240px]"
              className="!py-2 !pl-3 !pr-3 text-sm"
              options={[
                { value: 'all', label: t('pages.labs.allMetrics') },
                ...metrics.map((metric) => ({ value: metric, label: metric })),
              ]}
            />
            <SelectField
              ariaLabel={t('pages.labs.dateFilter')}
              value={dateRange}
              onChange={setDateRange}
              containerClassName="w-full sm:w-[220px]"
              className="!py-2 !pl-3 !pr-3 text-sm"
              options={[
                { value: 'all', label: t('pages.labs.allTime') },
                { value: '3m', label: t('pages.labs.last3Months') },
                { value: '6m', label: t('pages.labs.last6Months') },
                { value: '1y', label: t('pages.labs.lastYear') },
              ]}
            />
            <button onClick={() => setShowAddLab(true)} className="btn-primary text-sm !py-2 flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Add Lab Result
            </button>
          </div>}
        />

        {showAddLab && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-900">Log Lab Result</h2>
                <button onClick={() => setShowAddLab(false)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <form onSubmit={handleAddLab} className="space-y-3">
                <input required className="input-field" placeholder="Test Name (e.g. HbA1c, Fasting Blood Glucose)" value={labForm.testName} onChange={(e) => setLabForm({ ...labForm, testName: e.target.value })} />
                <div className="grid grid-cols-2 gap-3">
                  <input required type="number" step="0.01" className="input-field" placeholder="Value (e.g. 6.2)" value={labForm.value} onChange={(e) => setLabForm({ ...labForm, value: e.target.value })} />
                  <input required className="input-field" placeholder="Unit (e.g. %, mg/dL)" value={labForm.unit} onChange={(e) => setLabForm({ ...labForm, unit: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input required className="input-field" placeholder="Ref Range (e.g. <5.7 or 70-100)" value={labForm.referenceRange} onChange={(e) => setLabForm({ ...labForm, referenceRange: e.target.value })} />
                  <input className="input-field" placeholder="Category (e.g. metabolic)" value={labForm.category} onChange={(e) => setLabForm({ ...labForm, category: e.target.value })} />
                </div>
                <button type="submit" disabled={savingLab} className="btn-primary w-full disabled:opacity-50">
                  {savingLab ? 'Recording...' : 'Save Lab Result'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Chart */}
        <div className="card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-teal-600" />
              Trend View {activeUnit ? <span className="text-xs font-mono font-semibold text-teal-800 bg-teal-50 border border-teal-500/20 px-2.5 py-0.5 rounded-full">{activeUnit}</span> : null}
            </h2>
            {selectedMetric === 'all' && unitGroups.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter chart by unit">
                {unitGroups.map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setSelectedUnitGroup(unit)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                      activeUnit === unit
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                    }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            )}
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  domain={['auto', 'auto']}
                  width={46}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: any, name: any) => [`${value}${activeUnit ? ` ${activeUnit}` : ''}`, name]}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px -10px rgba(15,23,42,0.15)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                {chartMetrics.map((m, i) => (
                  <Line
                    key={m}
                    type="monotone"
                    dataKey={m}
                    stroke={chartColors[i % chartColors.length]}
                    strokeWidth={2.2}
                    dot={{ r: 3.5 }}
                    connectNulls
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-slate-500 text-center py-12">{t('coverage.labs.emptyFilter')}</p>
          )}
        </div>

        {/* Table */}
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/90 border-b border-slate-200/80 text-left">
                <tr>
                  <th className="px-4 py-3.5 text-slate-500">{t('coverage.labs.test')}</th>
                  <th className="px-4 py-3.5 text-slate-500">{t('coverage.labs.value')}</th>
                  <th className="px-4 py-3.5 text-slate-500">{t('coverage.labs.range')}</th>
                  <th className="px-4 py-3.5 text-slate-500">{t('coverage.labs.date')}</th>
                  <th className="px-4 py-3.5 text-slate-500">{t('coverage.labs.facility')}</th>
                  <th className="px-4 py-3.5 text-slate-500">{t('coverage.labs.status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLabs.map((lab: any) => {
                  const abnormal = evaluateLabAbnormal(lab.value, lab.referenceRange, lab.isAbnormal);
                  return (
                    <tr key={lab.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900">{lab.testName}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-sm">
                          {lab.value} <span className="text-slate-400">{lab.unit}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{lab.referenceRange}</td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(lab.testDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{lab.facility?.name || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          abnormal ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'
                        }`}>
                          {abnormal ? t('coverage.labs.abnormal') : t('coverage.labs.normal')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredLabs.length === 0 && (
            <p className="text-sm text-slate-500 text-center py-8">{t('coverage.labs.empty')}</p>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
