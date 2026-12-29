import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft, BarChart3, Brain, Building, Calendar, ChevronLeft, ChevronRight,
  DollarSign, ExternalLink, FileText, Mail, MessageCircle, RefreshCw, Search, Shield,
  Stethoscope, Upload, X, CheckCircle, Code,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { adminApi, documentsApi, facilitiesApi } from '../../api/endpoints';
import { evaluateLabAbnormal, formatEnumLabel, formatShortDate } from '../../utils/formatters';

export type AdminResourceKey =
  | 'users'
  | 'clinicians'
  | 'facilities'
  | 'medical-records'
  | 'lab-results'
  | 'documents'
  | 'insights'
  | 'appointments'
  | 'commissions'
  | 'contact-messages'
  | 'chat-sessions';

const fmt = (value: any) =>
  value === null || value === undefined || value === '' ? '—' : String(value);

const userDisplayName = (row: any) => {
  const name =
    row.fullName ||
    row.name ||
    row.patient?.fullName ||
    row.clinician?.fullName ||
    row.patientProfile?.fullName ||
    row.clinicianProfile?.fullName ||
    row.profile?.fullName;
  if (typeof name === 'string' && name.trim()) return name.trim();

  const emailName = typeof row.email === 'string' ? row.email.split('@')[0] : '';
  return emailName
    ? emailName.replace(/[._-]+/g, ' ').replace(/\b\w/g, (letter: string) => letter.toUpperCase())
    : '—';
};

const boolBadge = (value: any, dangerWhenTrue = false) => (
  <span
    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
      value
        ? dangerWhenTrue
          ? 'bg-red-50 text-red-700'
          : 'bg-green-50 text-green-700'
        : 'bg-slate-100 text-slate-600'
    }`}
  >
    {value ? 'Yes' : 'No'}
  </span>
);

const statusBadge = (value: any) => (
  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-teal-50 text-teal-700 whitespace-nowrap">
    {formatEnumLabel(value)}
  </span>
);

async function openDocumentPdf(docId: string, fileName?: string) {
  try {
    const res = await documentsApi.getFile(docId);
    const rawType = res.headers?.['content-type'];
    const blob = new Blob([res.data], { type: typeof rawType === 'string' ? rawType : 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const opened = window.open(url, '_blank');
    if (!opened) {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = fileName || 'document.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setTimeout(() => URL.revokeObjectURL(url), 120_000);
  } catch {
    toast.error('Unable to open document PDF.');
  }
}

type Column = { key: string; label: string; render: (row: any) => ReactNode; className?: string };
type ResourceConfig = { titleKey: string; icon: any; columns: Column[] };

const configs: Record<AdminResourceKey, ResourceConfig> = {
  users: {
    titleKey: 'dashboardNav.users',
    icon: Shield,
    columns: [
      { key: 'name', label: 'Name', render: (r) => userDisplayName(r) },
      { key: 'email', label: 'Email', render: (r) => fmt(r.email) },
      { key: 'role', label: 'Role', render: (r) => statusBadge(r.role) },
      { key: 'isActive', label: 'Active', render: (r) => boolBadge(r.isActive) },
      { key: 'createdAt', label: 'Joined', render: (r) => formatShortDate(r.createdAt) },
    ],
  },
  clinicians: {
    titleKey: 'dashboardNav.clinicians',
    icon: Stethoscope,
    columns: [
      { key: 'fullName', label: 'Name', render: (r) => fmt(r.fullName) },
      { key: 'specialty', label: 'Specialty', render: (r) => fmt(r.specialty) },
      { key: 'city', label: 'City', render: (r) => fmt(r.city) },
      { key: 'consultationFee', label: 'Fee', render: (r) => r.consultationFee != null ? `${r.currency || 'PKR'} ${Number(r.consultationFee).toLocaleString()}` : '—' },
      { key: 'commissionRateOverride', label: 'Commission', render: (r) => r.commissionRateOverride != null ? `${r.commissionRateOverride}%` : 'Global' },
      { key: 'facilityName', label: 'Facility', render: (r) => fmt(r.facilityName) },
    ],
  },
  facilities: {
    titleKey: 'dashboardNav.facilities',
    icon: Building,
    columns: [
      { key: 'name', label: 'Name', render: (r) => fmt(r.name) },
      { key: 'type', label: 'Type', render: (r) => statusBadge(r.type) },
      { key: 'address', label: 'Address', render: (r) => fmt(r.address) },
      { key: 'isActive', label: 'Active', render: (r) => boolBadge(r.isActive) },
    ],
  },
  'medical-records': {
    titleKey: 'dashboardNav.medicalRecords',
    icon: FileText,
    columns: [
      { key: 'title', label: 'Title', render: (r) => fmt(r.title) },
      { key: 'recordType', label: 'Type', render: (r) => statusBadge(r.recordType) },
      { key: 'patient', label: 'Patient', render: (r) => fmt(r.patient?.fullName) },
      { key: 'facility', label: 'Facility', render: (r) => fmt(r.facility?.name) },
      { key: 'recordDate', label: 'Date', render: (r) => formatShortDate(r.recordDate) },
    ],
  },
  'lab-results': {
    titleKey: 'dashboardNav.labResults',
    icon: BarChart3,
    columns: [
      { key: 'testName', label: 'Test', render: (r) => fmt(r.testName) },
      { key: 'value', label: 'Value', render: (r) => `${fmt(r.value)} ${fmt(r.unit)}` },
      { key: 'referenceRange', label: 'Reference', render: (r) => fmt(r.referenceRange) },
      {
        key: 'isAbnormal',
        label: 'Abnormal',
        render: (r) => boolBadge(evaluateLabAbnormal(r.value, r.referenceRange, r.isAbnormal), true),
      },
      { key: 'patient', label: 'Patient', render: (r) => fmt(r.patient?.fullName) },
      { key: 'testDate', label: 'Date', render: (r) => formatShortDate(r.testDate) },
    ],
  },
  documents: {
    titleKey: 'dashboardNav.documents',
    icon: Upload,
    columns: [
      { key: 'fileName', label: 'File', render: (r) => <span className="block max-w-[180px] truncate" title={r.fileName}>{fmt(r.fileName)}</span> },
      { key: 'documentType', label: 'Type', render: (r) => fmt(r.documentType) },
      { key: 'ocrStatus', label: 'OCR', render: (r) => statusBadge(r.ocrStatus) },
      { key: 'ocrConfidence', label: 'Conf.', render: (r) => (r.ocrConfidence == null ? '—' : `${(r.ocrConfidence * 100).toFixed(0)}%`) },
      { key: 'patient', label: 'Patient', render: (r) => fmt(r.patient?.fullName) },
      {
        key: 'fileUrl',
        label: 'Document',
        render: (r) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void openDocumentPdf(r.id, r.fileName);
            }}
            className="inline-flex items-center gap-1 text-teal-600 hover:text-teal-700 hover:underline font-medium"
          >
            View <ExternalLink className="w-3 h-3" />
          </button>
        ),
      },
      { key: 'uploadDate', label: 'Uploaded', render: (r) => formatShortDate(r.uploadDate) },
    ],
  },
  insights: {
    titleKey: 'dashboardNav.aiInsights',
    icon: Brain,
    columns: [
      { key: 'insightText', label: 'Insight', render: (r) => <span className="block max-w-[300px] truncate" title={r.insightText}>{fmt(r.insightText)}</span> },
      { key: 'metric', label: 'Metric', render: (r) => fmt(r.metric) },
      { key: 'severity', label: 'Severity', render: (r) => statusBadge(r.severity) },
      { key: 'patient', label: 'Patient', render: (r) => fmt(r.patient?.fullName) },
      { key: 'generatedAt', label: 'Generated', render: (r) => formatShortDate(r.generatedAt) },
    ],
  },
  appointments: {
    titleKey: 'dashboardNav.appointments',
    icon: Calendar,
    columns: [
      { key: 'bookingReference', label: 'Ref', render: (r) => fmt(r.bookingReference) },
      { key: 'patient', label: 'Patient', render: (r) => fmt(r.patient?.fullName) },
      { key: 'clinician', label: 'Clinician', render: (r) => fmt(r.clinician?.fullName) },
      { key: 'consultationFee', label: 'Fee', render: (r) => r.consultationFee ? `${r.currency || 'PKR'} ${Number(r.consultationFee).toLocaleString()}` : '—' },
      { key: 'platformCommissionAmount', label: 'Commission', render: (r) => r.platformCommissionAmount ? `${r.currency || 'PKR'} ${Number(r.platformCommissionAmount).toLocaleString()} (${r.platformCommissionRate}%)` : '—' },
      { key: 'status', label: 'Status', render: (r) => statusBadge(r.status) },
      { key: 'isVirtual', label: 'Virtual', render: (r) => boolBadge(r.isVirtual) },
    ],
  },
  commissions: {
    titleKey: 'Platform Commissions',
    icon: DollarSign,
    columns: [
      { key: 'ref', label: 'Booking Ref', render: (r) => fmt(r.appointment?.bookingReference) },
      { key: 'clinician', label: 'Clinician', render: (r) => fmt(r.clinician?.fullName) },
      { key: 'patient', label: 'Patient', render: (r) => fmt(r.appointment?.patient?.fullName) },
      { key: 'grossAmount', label: 'Gross', render: (r) => `${r.currency || 'PKR'} ${Number(r.grossAmount || 0).toLocaleString()}` },
      { key: 'commissionAmount', label: 'Platform Cut', render: (r) => `${r.currency || 'PKR'} ${Number(r.commissionAmount || 0).toLocaleString()} (${r.commissionRate}%)` },
      { key: 'clinicianPayout', label: 'Doctor Payout', render: (r) => `${r.currency || 'PKR'} ${Number(r.clinicianPayout || 0).toLocaleString()}` },
      { key: 'status', label: 'Status', render: (r) => statusBadge(r.status) },
    ],
  },
  'contact-messages': {
    titleKey: 'Contact Inquiries',
    icon: Mail,
    columns: [
      { key: 'name', label: 'Name', render: (r) => fmt(r.name) },
      { key: 'email', label: 'Email', render: (r) => fmt(r.email) },
      { key: 'organization', label: 'Organization', render: (r) => fmt(r.organization) },
      { key: 'status', label: 'Status', render: (r) => statusBadge(r.status) },
      { key: 'createdAt', label: 'Received', render: (r) => formatShortDate(r.createdAt) },
    ],
  },
  'chat-sessions': {
    titleKey: 'dashboardNav.aiChatSessions',
    icon: MessageCircle,
    columns: [
      { key: 'title', label: 'Title', render: (r) => fmt(r.title) },
      { key: 'user', label: 'User', render: (r) => fmt(r.user?.email) },
      { key: 'messages', label: 'Messages', render: (r) => fmt(r._count?.messages ?? 0) },
      { key: 'updatedAt', label: 'Updated', render: (r) => formatShortDate(r.updatedAt) },
    ],
  },
};

function formatFieldEntries(record: Record<string, any>): { label: string; value: string }[] {
  const skipKeys = new Set(['passwordHash', 'refreshToken']);
  const entries: { label: string; value: string }[] = [];
  Object.entries(record || {}).forEach(([key, val]) => {
    if (skipKeys.has(key) || val === undefined || val === null || val === '') return;
    if (typeof val === 'object' && !Array.isArray(val)) {
      const nestedName = val.fullName || val.name || val.email || val.bookingReference;
      if (nestedName) {
        entries.push({ label: formatEnumLabel(key), value: String(nestedName) });
      }
      return;
    }
    if (Array.isArray(val)) {
      if (val.length > 0) entries.push({ label: formatEnumLabel(key), value: val.join(', ') });
      return;
    }
    if (typeof val === 'boolean') {
      entries.push({ label: formatEnumLabel(key), value: val ? 'Yes' : 'No' });
      return;
    }
    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val)) {
      entries.push({ label: formatEnumLabel(key), value: new Date(val).toLocaleString() });
      return;
    }
    const enumKeys = new Set(['recordType', 'status', 'role', 'ocrStatus', 'severity', 'type', 'sourceFormat', 'paymentStatus']);
    const formattedVal = enumKeys.has(key) && typeof val === 'string' ? formatEnumLabel(val) : String(val);
    entries.push({ label: formatEnumLabel(key), value: formattedVal });
  });
  return entries;
}

export default function AdminResourcePage({ resource }: { resource: AdminResourceKey }) {
  const { t } = useTranslation();
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [reloadToken, setReloadToken] = useState(0);
  const [selected, setSelected] = useState<any>(null);
  const [showRawJson, setShowRawJson] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const config = configs[resource];

  useEffect(() => {
    setPage(1);
    setSearch('');
    setDebouncedSearch('');
    setSelected(null);
    setShowRawJson(false);
  }, [resource]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminApi.resource(resource, { page, limit: 20, search: debouncedSearch })
      .then((res) => {
        if (!active) return;
        setItems(res.data.data || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
        setError('');
      })
      .catch(() => {
        if (active) setError('Unable to load records. Please try again.');
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => { active = false; };
  }, [resource, page, debouncedSearch, reloadToken]);

  return (
    <DashboardLayout role="admin">
      <div className="space-y-5">
        <DashboardPageHero
          title={t(config.titleKey, { defaultValue: config.titleKey })}
          subtitle={t('pages.adminResource.description')}
          actions={<>
            <Link to="/dashboard/admin" className="btn-ghost text-sm flex items-center gap-1" title={t('common.back')}>
              <ArrowLeft className="w-5 h-5" />
              {t('common.back')}
            </Link>
            <button
              type="button"
              onClick={() => { setRefreshing(true); setReloadToken((value) => value + 1); }}
              disabled={refreshing}
              className="btn-secondary text-sm flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} /> {t('common.refresh')}
            </button>
          </>}
        />

        {error && <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">{error}</div>}

        <div className="card !p-0 overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px] sm:max-w-sm">
              <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                aria-label={t('common.search')}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('common.search')}
                className="w-full ps-9 pe-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <span className="text-xs text-slate-500">Click any row to inspect details & actions</span>
          </div>

          {loading ? (
            <div className="p-4"><LoadingSkeleton variant="table" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50/90 border-b border-slate-200/80 text-left">
                  <tr>
                    {config.columns.map((column) => (
                      <th key={column.key} className="px-4 py-3.5 text-slate-500 whitespace-nowrap">{column.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => { setSelected(row); setShowRawJson(false); }}
                      className="cursor-pointer hover:bg-teal-50/40 transition-colors"
                    >
                      {config.columns.map((column) => (
                        <td key={column.key} className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                          {column.render(row)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={config.columns.length} className="px-4 py-10 text-center text-sm text-slate-500">
                        {t('common.noData')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="px-4 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>{total} records · Page {page} of {totalPages || 1}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1}
                className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 flex items-center gap-1 hover:bg-slate-50"
              >
                <ChevronLeft className="w-3 h-3" /> {t('common.previous')}
              </button>
              <button
                type="button"
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={page >= totalPages}
                className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 flex items-center gap-1 hover:bg-slate-50"
              >
                {t('common.next')} <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-[60] flex justify-end bg-black/35" onClick={() => setSelected(null)}>
          <div className="w-full max-w-lg h-full bg-white shadow-2xl overflow-y-auto p-6" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-900">{t('adminResource.details')}</h2>
              <button
                type="button"
                aria-label={t('common.close')}
                onClick={() => setSelected(null)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Admin Actions */}
            {resource === 'documents' && (
              <div className="mb-4">
                <button
                  type="button"
                  onClick={() => void openDocumentPdf(selected.id, selected.fileName)}
                  className="btn-primary text-xs w-full flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" /> Open PDF Document
                </button>
              </div>
            )}
            {resource === 'commissions' && selected.status !== 'settled' && selected.status !== 'voided' && (
              <div className="mb-4">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminApi.settleCommission(selected.id, 'Settled via Admin Console');
                      toast.success('Commission payout marked as settled');
                      setSelected(null);
                      setReloadToken((v) => v + 1);
                    } catch {
                      toast.error('Failed to settle commission');
                    }
                  }}
                  className="btn-primary text-xs w-full flex items-center justify-center gap-1.5"
                >
                  <CheckCircle className="w-4 h-4" /> Mark Clinician Payout Settled ({selected.currency} {Number(selected.clinicianPayout || 0).toLocaleString()})
                </button>
              </div>
            )}
            {resource === 'users' && (
              <div className="mb-4">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminApi.setUserStatus(selected.id, !selected.isActive);
                      toast.success(`User ${selected.isActive ? 'deactivated' : 'activated'}`);
                      setSelected(null);
                      setReloadToken((v) => v + 1);
                    } catch {
                      toast.error('Failed to update user status');
                    }
                  }}
                  className="btn-secondary text-xs w-full"
                >
                  {selected.isActive ? 'Deactivate User Account' : 'Activate User Account'}
                </button>
              </div>
            )}
            {resource === 'clinicians' && (
              <div className="mb-4 flex items-center gap-2">
                <input
                  id="clinician-comm-override"
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  defaultValue={selected.commissionRateOverride ?? ''}
                  placeholder="Global default"
                  className="input-field !py-1.5 text-xs flex-1"
                />
                <button
                  onClick={async () => {
                    const input = document.getElementById('clinician-comm-override') as HTMLInputElement | null;
                    const raw = input?.value?.trim() || '';
                    const val = raw === '' ? null : Number(raw);
                    try {
                      await adminApi.setClinicianCommission(selected.id, val);
                      toast.success(val === null ? 'Reset to global commission rate' : `Clinician commission set to ${val}%`);
                      setSelected(null);
                      setReloadToken((v) => v + 1);
                    } catch {
                      toast.error('Failed to update clinician commission override');
                    }
                  }}
                  className="btn-primary text-xs !py-1.5 !px-3 whitespace-nowrap"
                >
                  Save Comm %
                </button>
              </div>
            )}
            {resource === 'facilities' && (
              <div className="mb-4">
                <button
                  onClick={async () => {
                    try {
                      await facilitiesApi.setStatus(selected.id, !selected.isActive);
                      toast.success(`Facility ${selected.isActive ? 'deactivated' : 'activated'}`);
                      setSelected(null);
                      setReloadToken((v) => v + 1);
                    } catch {
                      toast.error('Failed to update facility status');
                    }
                  }}
                  className="btn-secondary text-xs w-full"
                >
                  {selected.isActive ? 'Deactivate Facility' : 'Activate Facility'}
                </button>
              </div>
            )}
            {resource === 'contact-messages' && selected.status !== 'resolved' && (
              <div className="mb-4 flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminApi.updateContactMessageStatus(selected.id, 'resolved');
                      toast.success('Inquiry marked as resolved');
                      setSelected(null);
                      setReloadToken((v) => v + 1);
                    } catch {
                      toast.error('Failed to update inquiry');
                    }
                  }}
                  className="btn-primary text-xs flex-1"
                >
                  Mark Resolved
                </button>
              </div>
            )}

            {/* Structured readable details */}
            <dl className="space-y-2.5 mb-5">
              {formatFieldEntries(selected).map((entry) => (
                <div key={entry.label} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{entry.label}</dt>
                  <dd className="mt-1 text-sm text-slate-800 whitespace-pre-wrap break-words leading-relaxed">{entry.value}</dd>
                </div>
              ))}
            </dl>

            {/* Optional Raw JSON toggle */}
            <button
              type="button"
              onClick={() => setShowRawJson((v) => !v)}
              className="text-xs font-medium text-slate-500 hover:text-teal-700 inline-flex items-center gap-1.5 mb-2"
            >
              <Code className="w-3.5 h-3.5" /> {showRawJson ? 'Hide Raw JSON' : 'Show Raw JSON'}
            </button>
            {showRawJson && (
              <pre className="text-xs leading-relaxed bg-slate-50 border border-slate-100 rounded-xl p-4 overflow-x-auto whitespace-pre-wrap break-words">
                {JSON.stringify(selected, null, 2)}
              </pre>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
