import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import { useAuth } from '../../contexts/AuthContext';
import { patientsApi } from '../../api/endpoints';
import { Brain, TrendingDown, TrendingUp, Minus, AlertTriangle, Sparkles, RefreshCw } from 'lucide-react';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import FormattedAiText from '../../components/FormattedAiText';
import { useTranslation } from 'react-i18next';
import { dedupeInsights, formatEnumLabel } from '../../utils/formatters';

const severityColors: Record<string, string> = {
  positive: 'bg-emerald-50 border border-emerald-200/80 text-emerald-700',
  info: 'bg-sky-50 border border-sky-200/80 text-sky-700',
  warning: 'bg-amber-50 border border-amber-200/80 text-amber-700',
};

const severityIcons: Record<string, any> = {
  positive: TrendingDown,
  info: Minus,
  warning: AlertTriangle,
};

export default function PatientInsights() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [insights, setInsights] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadInsights = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const patientId = user?.patient?.id;
      if (!patientId) {
        setInsights([]);
        return;
      }
      const res = await patientsApi.insights(patientId);
      const payload = res.data;
      const raw = Array.isArray(payload) ? payload : payload?.data || payload?.items || [];
      setInsights(dedupeInsights(raw));
    } catch (err) {
      console.error('Failed to load insights:', err);
      setInsights([]);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadInsights(); }, [user?.patient?.id]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const patientId = user?.patient?.id;
      if (!patientId) return;
      await patientsApi.generateInsights(patientId);
      await loadInsights();
    } catch (err) {
      console.error('Failed to generate insights:', err);
    } finally {
      setGenerating(false);
    }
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
        <DashboardPageHero
          title={t('pages.insights.title')}
          subtitle={t('pages.insights.description')}
          actions={<button
            onClick={handleGenerate}
            disabled={generating}
            className="btn-primary text-sm !py-2.5 flex items-center gap-2 disabled:opacity-50"
          >
            {generating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {generating ? t('pages.insights.analyzing') : t('pages.insights.generate')}
          </button>}
        />

        {loadError && (
          <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 w-4 h-4 shrink-0" />
            <div>
              <div className="font-semibold">{t('errors.sectionTitle')}</div>
              <p className="mt-1 text-xs">{t('errors.description')}</p>
              <button onClick={loadInsights} className="mt-2 text-xs font-semibold underline">{t('errors.tryAgain')}</button>
            </div>
          </div>
        )}

        <div className="grid gap-4">
          {insights.map((ins: any, i: number) => {
            const Icon = severityIcons[ins.severity] || Minus;
            const colorClass = severityColors[ins.severity] || 'bg-slate-50 border border-slate-200 text-slate-600';

            return (
              <div
                key={ins.id || i}
                className={`card p-5 transition-all hover:shadow-elevated ${ins.severity === 'warning' ? '!border-amber-200/90' : ''}`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="text-sm font-display font-bold text-slate-900">
                        {formatEnumLabel(ins.category || 'General')}
                      </span>
                      {ins.metric && (
                        <span className="px-2.5 py-0.5 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
                          {ins.metric}
                        </span>
                      )}
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        ins.severity === 'positive' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70' :
                        ins.severity === 'warning' ? 'bg-amber-50 text-amber-700 border border-amber-200/70' :
                        'bg-sky-50 text-sky-700 border border-sky-200/70'
                      }`}>
                        {formatEnumLabel(ins.severity)}
                      </span>
                    </div>
                    <div className="text-sm text-slate-700 leading-relaxed">
                      <FormattedAiText text={ins.insightText || ''} />
                    </div>
                    <div className="mt-2.5 text-xs text-slate-400">
                      Generated {new Date(ins.generatedAt).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {insights.length > 0 && <p className="text-xs text-slate-500">{t('aiOutput.disclaimer')}</p>}

        {!loadError && insights.length === 0 && (
          <div className="card text-center py-16">
            <Brain className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 mb-4">{t('coverage.empty.insights')}</p>
            <button onClick={handleGenerate} disabled={generating} className="btn-primary text-sm">
              {generating ? t('coverage.symptomsExtras.generating') : t('coverage.symptomsExtras.firstInsights')}
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
