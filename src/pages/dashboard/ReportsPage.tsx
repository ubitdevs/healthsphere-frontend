import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import FormattedAiText from '../../components/FormattedAiText';
import {
  FileText,
  RefreshCw,
  Brain,
  Calendar,
  Activity,
  AlertTriangle,
  Download,
  Share2,
  Trash2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { reportsApi } from '../../api/endpoints';
import { useTranslation } from 'react-i18next';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import toast from 'react-hot-toast';
import { formatEnumLabel, formatReportTitle } from '../../utils/formatters';

const reportTypes = [
  { type: 'comprehensive', icon: Brain },
  { type: 'lab_summary', icon: Activity },
  { type: 'risk_profile', icon: FileText },
  { type: 'medication_review', icon: Calendar },
];

interface ParsedSection {
  heading: string;
  items: string[];
  paragraphs: string[];
}

function parseReportSections(content?: string): ParsedSection[] {
  if (!content) return [];
  const sections: ParsedSection[] = [];
  let current: ParsedSection = { heading: 'Report Details', items: [], paragraphs: [] };

  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    const h2 = line.match(/^#{1,3}\s+(.*)$/);
    if (h2) {
      if (current.items.length || current.paragraphs.length) {
        sections.push(current);
      }
      current = { heading: h2[1].replace(/\*\*/g, '').trim(), items: [], paragraphs: [] };
      continue;
    }
    const bullet = line.match(/^[-•*]\s+(.*)$/);
    if (bullet) {
      current.items.push(bullet[1].replace(/\*\*/g, '').trim());
    } else {
      current.paragraphs.push(line.replace(/\*\*/g, '').trim());
    }
  }
  if (current.items.length || current.paragraphs.length) {
    sections.push(current);
  }
  return sections;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const patientId = user?.patient?.id;
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generatingType, setGeneratingType] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);

  const load = async () => {
    if (!patientId) {
      setLoading(false);
      setError(t('errors.sectionTitle'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await reportsApi.list(patientId);
      const items = res.data?.data || res.data?.items || [];
      setReports(items);
      const reportId = new URLSearchParams(window.location.search).get('report');
      if (reportId) {
        try {
          const detail = await reportsApi.get(reportId);
          if (detail.data) setSelectedReport(detail.data);
        } catch (err) {
          console.error('Failed to load shared report:', err);
        }
      } else if (items.length > 0 && !selectedReport) {
        setSelectedReport(items[0]);
      }
    } catch (err) {
      console.error('Failed to load reports:', err);
      setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [patientId]);

  const generateReport = async (type: string) => {
    if (!patientId || generatingType) return;
    setGeneratingType(type);
    setError('');
    try {
      const res = await reportsApi.create(patientId, type);
      setReports((prev) => [res.data, ...prev]);
      setSelectedReport(res.data);
      toast.success('Live health report generated from your latest records!');
    } catch (err) {
      console.error('Failed to generate report:', err);
      setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
      toast.error('Failed to generate report.');
    } finally {
      setGeneratingType(null);
    }
  };

  const selectReport = async (report: any) => {
    if (selectedReport?.id === report.id) {
      setSelectedReport(null);
      return;
    }
    setDetailLoading(true);
    try {
      const res = await reportsApi.get(report.id);
      setSelectedReport(res.data || report);
    } catch (err) {
      console.error('Failed to load report details:', err);
      setSelectedReport(report);
    } finally {
      setDetailLoading(false);
    }
  };

  const deleteReport = async (id: string) => {
    try {
      await reportsApi.remove(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
      if (selectedReport?.id === id) setSelectedReport(null);
      toast.success('Report deleted.');
    } catch {
      toast.error('Failed to delete report.');
    }
  };

  const shareReport = async (report: any) => {
    const link = `${window.location.origin}${window.location.pathname}?report=${encodeURIComponent(report.id)}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Report link copied to clipboard.');
    } catch (err) {
      console.error('Failed to copy report link:', err);
      toast.error('Could not copy report link.');
    }
  };

  const downloadPdf = async (report: any) => {
    try {
      const res = await reportsApi.downloadPdf(report.id);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${formatReportTitle(report.title, report.reportType).replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (err) {
      console.error('Failed to download report PDF:', err);
      toast.error('Could not download report PDF.');
    }
  };

  const typeLabel = (type: string) => {
    const index = reportTypes.findIndex((opt) => opt.type === type);
    return index >= 0
      ? t(`coverage.reports.options.${index}.label`)
      : formatEnumLabel(type);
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
              {error && <p className="mt-1 text-xs">{error}</p>}
              <button onClick={load} className="mt-2 text-xs font-semibold underline">{t('errors.tryAgain')}</button>
            </div>
          </div>
        )}

        <DashboardPageHero title={t('pages.reports.title')} subtitle={t('pages.reports.description')} />

        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">{t('pages.reports.generate')}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {reportTypes.map((opt, idx) => {
              const isThisGenerating = generatingType === opt.type;
              return (
                <motion.button
                  key={opt.type}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => generateReport(opt.type)}
                  disabled={Boolean(generatingType)}
                  className="flex flex-col items-center gap-2 p-4 bg-slate-50 rounded-xl hover:bg-teal-50 hover:border-teal-300 border border-transparent transition-all disabled:opacity-50"
                >
                  {isThisGenerating ? (
                    <RefreshCw className="w-6 h-6 text-teal-600 animate-spin" />
                  ) : (
                    <opt.icon className="w-6 h-6 text-teal-600" />
                  )}
                  <span className="text-sm font-medium text-slate-900">{t(`coverage.reports.options.${idx}.label`)}</span>
                  <span className="text-xs text-slate-500 text-center">{t(`coverage.reports.options.${idx}.description`)}</span>
                </motion.button>
              );
            })}
          </div>
          {generatingType && (
            <div className="flex items-center gap-2 mt-4 text-sm text-teal-600">
              <RefreshCw className="w-4 h-4 animate-spin" />
              {t('pages.reports.generating')}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="font-semibold text-slate-900">{t('pages.reports.history')}</h2>
          <AnimatePresence>
            {reports.map((report, idx) => {
              const isExpanded = selectedReport?.id === report.id;
              const sections = isExpanded ? parseReportSections(selectedReport?.detailedContent) : [];
              return (
                <motion.div
                  key={report.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="rounded-2xl border border-slate-200/90 bg-white shadow-surface overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => selectReport(report)}
                    className="w-full p-5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-teal-600" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {formatReportTitle(report.title, report.reportType)}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Generated {new Date(report.generatedAt).toLocaleString()} · Source: {formatEnumLabel(report.generatedBy || 'ai')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="badge-teal text-xs">{typeLabel(report.reportType)}</span>
                      {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </div>
                  </button>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="px-5 pb-5 border-t border-slate-100 space-y-4"
                      >
                        {detailLoading && (
                          <p className="flex items-center gap-2 text-xs text-teal-600 pt-4">
                            <RefreshCw className="w-3 h-3 animate-spin" /> {t('loading.content')}
                          </p>
                        )}

                        {/* Formatted Executive Summary */}
                        <div className="mt-4 rounded-xl bg-teal-50/70 border border-teal-100 p-4 space-y-1.5">
                          <div className="text-xs font-bold uppercase tracking-wider text-teal-800">
                            Executive Summary
                          </div>
                          <div className="text-sm text-slate-800 leading-relaxed">
                            <FormattedAiText text={selectedReport.summary || ''} />
                          </div>
                        </div>

                        {/* Formatted Structured Sections (Zero raw markdown/pre) */}
                        {sections.length > 0 && (
                          <div className="grid md:grid-cols-2 gap-3">
                            {sections
                              .filter((s) => s.heading.toLowerCase() !== 'executive summary')
                              .map((section, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-2"
                                >
                                  <h3 className="text-xs font-bold uppercase tracking-wider text-teal-700 border-b border-slate-200/70 pb-1.5">
                                    {section.heading}
                                  </h3>
                                  {section.paragraphs.map((p, pIdx) => (
                                    <p key={pIdx} className="text-xs text-slate-700 leading-relaxed">
                                      {p}
                                    </p>
                                  ))}
                                  {section.items.length > 0 && (
                                    <ul className="space-y-1.5">
                                      {section.items.map((item, iIdx) => {
                                        const isFlagged = /\[Flagged\]|⚠️|HIGH risk/i.test(item);
                                        const isNormal = /\[Normal\]|✅|LOW risk/i.test(item);
                                        return (
                                          <li
                                            key={iIdx}
                                            className="text-xs text-slate-700 flex items-start gap-2 leading-relaxed"
                                          >
                                            <span
                                              className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                                                isFlagged ? 'bg-amber-500' : isNormal ? 'bg-emerald-500' : 'bg-teal-500'
                                              }`}
                                            />
                                            <span>{item}</span>
                                          </li>
                                        );
                                      })}
                                    </ul>
                                  )}
                                </div>
                              ))}
                          </div>
                        )}

                        <p className="text-xs text-slate-500">{t('aiOutput.disclaimer')}</p>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => downloadPdf(report)}
                              className="btn-primary text-xs !py-2 !px-3.5 inline-flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5" /> Download PDF
                            </button>
                            <button
                              onClick={() => shareReport(report)}
                              className="btn-secondary text-xs !py-2 !px-3 inline-flex items-center gap-1.5"
                            >
                              <Share2 className="w-3.5 h-3.5" /> {t('common.shareWithClinician')}
                            </button>
                          </div>
                          <button
                            onClick={() => deleteReport(report.id)}
                            className="px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-red-600 hover:bg-red-50 inline-flex items-center gap-1 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {reports.length === 0 && (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-100 text-sm text-slate-500">
              No health reports yet. Click any report type above to generate one live from your records.
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
