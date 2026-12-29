import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import FormattedAiText from '../../components/FormattedAiText';
import { useAuth } from '../../contexts/AuthContext';
import { symptomsApi } from '../../api/endpoints';
import { Stethoscope, Plus, Brain, Activity, AlertTriangle, X, Search, Trash2, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import toast from 'react-hot-toast';

interface SymptomEntry {
  id: string;
  symptoms: string[];
  severity: number;
  duration?: string;
  notes?: string;
  aiTriage?: string;
  loggedAt: string;
}

const isUrgentTriage = (triage?: string) =>
  /urgent|emergency|red-flag|seek urgent care/i.test(triage || '');

export default function SymptomsPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const patientId = user?.patient?.id;
  const [logs, setLogs] = useState<SymptomEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [form, setForm] = useState({ symptoms: '', severity: 5, duration: '', notes: '' });

  const loadAnalysis = async () => {
    if (!patientId) return;
    const res = await symptomsApi.analysis(patientId);
    const data = res.data || {};
    const top: { name: string; count: number }[] =
      data.topSymptoms && !Array.isArray(data.topSymptoms)
        ? Object.entries(data.topSymptoms).map(([name, count]) => ({ name, count: Number(count) }))
        : Array.isArray(data.topSymptoms)
          ? data.topSymptoms
          : [];
    setAnalysis({ ...data, topSymptoms: top });
  };

  const load = async () => {
    if (!patientId) {
      setLoading(false);
      setError(true);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const res = await symptomsApi.list(patientId);
      setLogs(res.data?.data || res.data?.items || []);
      try {
        await loadAnalysis();
      } catch (err) {
        console.error('Failed to load symptom analysis:', err);
      }
    } catch (err) {
      console.error('Failed to load symptoms:', err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [patientId]);

  const addEntry = async () => {
    const symptoms = form.symptoms.split(',').map((s) => s.trim()).filter(Boolean);
    if (!symptoms.length || !patientId || saving) return;
    setSaving(true);
    try {
      const res = await symptomsApi.create(patientId, {
        symptoms,
        severity: form.severity,
        duration: form.duration.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });
      setLogs((prev) => [res.data, ...prev]);
      setForm({ symptoms: '', severity: 5, duration: '', notes: '' });
      setShowAdd(false);
      toast.success('Symptom logged with live AI triage!');
      try {
        await loadAnalysis();
      } catch (err) {
        console.error('Failed to refresh symptom analysis:', err);
      }
    } catch (err) {
      console.error('Failed to log symptoms:', err);
      toast.error('Failed to log symptom.');
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const deleteEntry = async (id: string) => {
    try {
      await symptomsApi.remove(id);
      setLogs((prev) => prev.filter((l) => l.id !== id));
      toast.success('Symptom log deleted.');
      loadAnalysis().catch(() => {});
    } catch {
      toast.error('Failed to delete symptom log.');
    }
  };

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      await loadAnalysis();
      toast.success('Live symptom pattern analysis updated.');
    } catch (err) {
      console.error('Failed to analyze symptoms:', err);
      setError(true);
    } finally {
      setAnalyzing(false);
    }
  };

  const severityColor = (s: number) => {
    if (s <= 3) return 'bg-green-100 text-green-700';
    if (s <= 6) return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-700';
  };

  if (loading) {
    return (
      <DashboardLayout role="patient">
        <LoadingSkeleton variant="list" rows={4} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="patient">
      <div className="space-y-6">
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 w-4 h-4 shrink-0" />
            <div>
              <div className="font-semibold">{t('errors.sectionTitle')}</div>
              <p className="mt-1 text-xs">{t('errors.description')}</p>
              <button onClick={load} className="mt-2 text-xs font-semibold underline">{t('errors.tryAgain')}</button>
            </div>
          </div>
        )}

        <DashboardPageHero
          title={t('pages.symptoms.title')}
          subtitle={t('pages.symptoms.description')}
          actions={
            <>
              <button
                onClick={runAnalysis}
                disabled={analyzing || logs.length === 0}
                className="btn-secondary text-sm flex items-center gap-2 disabled:opacity-50"
              >
                <Brain className={`w-4 h-4 ${analyzing ? 'animate-spin' : ''}`} />
                {analyzing ? t('pages.insights.analyzing') : t('pages.symptoms.analyze')}
              </button>
              <button onClick={() => setShowAdd(true)} className="btn-primary text-sm flex items-center gap-2">
                <Plus className="w-4 h-4" /> {t('pages.symptoms.log')}
              </button>
            </>
          }
        />

        {/* Live Pattern Analysis & Charts */}
        <AnimatePresence>
          {analysis && analysis.totalLogs > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="card space-y-5 overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                  <Brain className="w-5 h-5 text-purple-600" /> {t('pages.symptoms.analysis')}
                </h2>
                {analysis.analyzedAt && (
                  <span className="text-[11px] text-slate-400">
                    Live updated {new Date(analysis.analyzedAt).toLocaleTimeString()}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-teal-50 rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-teal-700">{analysis.totalLogs}</div>
                  <div className="text-xs text-teal-600">{t('pages.symptoms.totalLogs')}</div>
                </div>
                <div className="bg-yellow-50 rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-yellow-700">{analysis.averageSeverity}/10</div>
                  <div className="text-xs text-yellow-600">{t('pages.symptoms.averageSeverity')}</div>
                </div>
                <div className="bg-purple-50 rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-purple-700">
                    {analysis.uniqueSymptomsCount ?? analysis.topSymptoms.length}
                  </div>
                  <div className="text-xs text-purple-600">{t('pages.symptoms.uniqueSymptoms')}</div>
                </div>
                <div className="bg-rose-50 rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-rose-700">{analysis.maxSeverity ?? 0}/10</div>
                  <div className="text-xs text-rose-600">Peak Severity</div>
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-slate-700 mb-2">{t('pages.symptoms.topSymptoms')}</h3>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={analysis.topSymptoms} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0F8B8D" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {analysis.severityTimeline?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-teal-600" /> Severity Trend Over Time
                    </h3>
                    <ResponsiveContainer width="100%" height={180}>
                      <LineChart data={analysis.severityTimeline}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                        <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="severity" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} name="Severity (/10)" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {analysis.aiAnalysis && (
                <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 space-y-1.5">
                  <div className="text-xs text-purple-900 font-semibold">{t('coverage.symptoms.aiSummary')}</div>
                  <div className="text-xs text-purple-800 leading-relaxed">
                    <FormattedAiText text={analysis.aiAnalysis} />
                  </div>
                  <p className="pt-1 text-[11px] text-slate-500">{t('aiOutput.disclaimer')}</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Symptom Log Entries */}
        <div className="space-y-3">
          <AnimatePresence>
            {logs.map((log, idx) => {
              const urgent = isUrgentTriage(log.aiTriage);
              return (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="card space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${severityColor(log.severity)}`}>
                        <Activity className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap gap-2 mb-1">
                          {log.symptoms.map((s, i) => (
                            <span key={i} className="px-2.5 py-0.5 bg-slate-100 text-slate-800 rounded-full text-xs font-medium">
                              {s}
                            </span>
                          ))}
                          {urgent && (
                            <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[11px] font-bold uppercase">
                              Urgent
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 space-x-2">
                          <span>{t('coverage.symptoms.severity', { value: log.severity })}</span>
                          {log.duration && <span>• {t('coverage.symptoms.duration', { value: log.duration })}</span>}
                          <span>• {new Date(log.loggedAt).toLocaleString()}</span>
                        </div>
                        {log.notes && (
                          <p className="text-xs text-slate-500 mt-1 italic">{log.notes}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/dashboard/patient/find-doctor?symptoms=${encodeURIComponent(log.symptoms.join(', '))}`}
                        className="px-2.5 py-1.5 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Search className="w-3.5 h-3.5" /> Match Doctor
                      </Link>
                      <button
                        type="button"
                        onClick={() => deleteEntry(log.id)}
                        title="Delete log"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {log.aiTriage && (
                    <div
                      className={`rounded-xl p-3 text-xs leading-relaxed border ${
                        urgent
                          ? 'bg-red-50 border-red-200 text-red-800'
                          : 'bg-teal-50/60 border-teal-100 text-slate-700'
                      }`}
                    >
                      <div className="font-semibold mb-0.5 flex items-center gap-1.5">
                        <Brain className="w-3.5 h-3.5" /> Live AI Triage Assessment
                      </div>
                      <FormattedAiText text={log.aiTriage} />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
          {logs.length > 0 && (
            <p className="text-xs text-slate-500">{t('aiOutput.disclaimer')}</p>
          )}
        </div>

        {logs.length === 0 && (
          <div className="text-center py-16 card">
            <Stethoscope className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 mb-4">{t('coverage.symptoms.empty')}</p>
            <button onClick={() => setShowAdd(true)} className="btn-primary text-sm">{t('coverage.symptoms.logFirst')}</button>
          </div>
        )}

        <AnimatePresence>
          {showAdd && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
              onClick={() => setShowAdd(false)}
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md"
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold">{t('coverage.symptoms.logTitle')}</h2>
                  <button onClick={() => setShowAdd(false)}><X className="w-5 h-5 text-slate-400" /></button>
                </div>
                <div className="space-y-3">
                  <input className="input-field" placeholder={t('coverage.symptoms.symptomsPlaceholder')} value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} />
                  <div>
                    <label className="text-sm text-slate-600 mb-1 block">{t('coverage.symptoms.severity', { value: form.severity })}</label>
                    <input type="range" min="1" max="10" value={form.severity} onChange={(e) => setForm({ ...form, severity: parseInt(e.target.value) })} className="w-full accent-teal-600" />
                  </div>
                  <input className="input-field" placeholder={t('coverage.symptoms.durationPlaceholder')} value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
                  <textarea className="input-field resize-none" rows={2} placeholder={t('coverage.symptoms.notesPlaceholder')} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
                <button onClick={addEntry} disabled={saving} className="btn-primary w-full mt-4 disabled:opacity-50">
                  {saving ? 'Analyzing with AI & Saving...' : t('coverage.symptoms.logButton')}
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
}
