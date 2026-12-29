export function formatEnumLabel(value?: string | null): string {
  if (!value) return '—';
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .replace(/\bId\b/g, 'ID')
    .replace(/\bOcr\b/g, 'OCR')
    .replace(/\bUrl\b/g, 'URL')
    .replace(/\bAi\b/g, 'AI');
}

export function formatReportTitle(title?: string | null, reportType?: string | null): string {
  const raw = title?.trim();
  if (!raw && reportType) return `${formatEnumLabel(reportType)} Health Report`;
  if (!raw) return 'Health Report';
  return raw.replace(/\b([a-zA-Z]+_[a-zA-Z_]+)\b/g, (match) => formatEnumLabel(match));
}

export function formatDoctorName(name?: string | null): string {
  if (!name) return 'Clinician';
  const cleaned = name.trim().replace(/^dr\.?\s+/i, '');
  return cleaned ? `Dr. ${cleaned}` : 'Clinician';
}

export function stripDoctorPrefix(name?: string | null): string {
  if (!name) return '';
  return name.trim().replace(/^dr\.?\s+/i, '');
}

const ROUTE_LABELS: Record<string, string> = {
  patient: 'Patient Overview',
  clinician: 'Clinician Dashboard',
  admin: 'Admin Dashboard',
  'find-doctor': 'Find a Doctor',
  timeline: 'Medical Timeline',
  labs: 'Lab Results',
  'lab-results': 'Lab Results',
  insights: 'AI Insights',
  chat: 'AI Assistant',
  'chat-sessions': 'AI Chat Sessions',
  documents: 'Documents & OCR',
  appointments: 'Appointments',
  medications: 'Medications',
  symptoms: 'Symptom Tracker',
  reports: 'Health Reports',
  notifications: 'Notifications',
  settings: 'Settings',
  patients: 'Patients',
  analytics: 'Analytics',
  users: 'Users',
  clinicians: 'Clinicians',
  facilities: 'Facilities',
  'medical-records': 'Medical Records',
  commissions: 'Commissions',
  'contact-messages': 'Inquiries',
};

export function formatNotificationLinkLabel(link?: string | null): string {
  if (!link) return 'View Details';
  if (/^https?:\/\//i.test(link)) return 'Open Link';
  const clean = link.split('?')[0].split('#')[0].replace(/\/+$/, '');
  const segments = clean.split('/').filter(Boolean);
  const last = segments[segments.length - 1];
  if (last && ROUTE_LABELS[last]) return `View ${ROUTE_LABELS[last]}`;
  if (segments.length >= 2 && ROUTE_LABELS[segments[1]]) return `View ${ROUTE_LABELS[segments[1]]}`;
  return 'View Details';
}

export function dedupeInsights<T extends { insightText?: string; metric?: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const normalized = String(item.insightText || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .slice(0, 90);
    const key = `${(item.metric || '').toLowerCase()}::${normalized}`;
    if (normalized && seen.has(key)) continue;
    if (normalized) seen.add(key);
    result.push(item);
  }
  return result;
}

export function evaluateLabAbnormal(value: unknown, referenceRange?: string | null, fallback?: boolean): boolean {
  const num = Number(value);
  if (!Number.isFinite(num) || !referenceRange) return Boolean(fallback);
  const r = referenceRange.trim();
  const lteMatch = r.match(/^<=\s*(\d+(?:\.\d+)?)$/);
  if (lteMatch) return num > Number(lteMatch[1]);
  const ltMatch = r.match(/^<\s*(\d+(?:\.\d+)?)$/);
  if (ltMatch) return num >= Number(ltMatch[1]);
  const gteMatch = r.match(/^>=\s*(\d+(?:\.\d+)?)$/);
  if (gteMatch) return num < Number(gteMatch[1]);
  const gtMatch = r.match(/^>\s*(\d+(?:\.\d+)?)$/);
  if (gtMatch) return num <= Number(gtMatch[1]);
  const bandMatch = r.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/);
  if (bandMatch) return num < Number(bandMatch[1]) || num > Number(bandMatch[2]);
  return Boolean(fallback);
}

export function stripMarkdown(value?: string | null): string {
  if (!value) return '';
  return String(value)
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatShortDate(value?: string | Date | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const NOTIFICATIONS_SYNC_EVENT = 'hs:notifications-updated';

export function emitNotificationsUpdated(count?: number) {
  window.dispatchEvent(new CustomEvent(NOTIFICATIONS_SYNC_EVENT, { detail: { count } }));
}
