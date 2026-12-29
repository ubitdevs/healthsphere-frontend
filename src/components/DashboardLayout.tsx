import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { notificationsApi, appointmentsApi } from '../api/endpoints';
import toast from 'react-hot-toast';
import { onNotification } from '../lib/socket';
import {
  HeartPulse, LayoutDashboard, Activity, Calendar, FileText,
  Brain, Upload, Settings, Bell, LogOut, Menu, X,
  MessageCircle, Pill, Stethoscope, FileBarChart,
  Shield, Users, Server, TrendingUp, BarChart3, Building,
  Search, DollarSign, Mail,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import ErrorBoundary from './ErrorBoundary';
import LanguageSwitcher from './LanguageSwitcher';
import { NOTIFICATIONS_SYNC_EVENT } from '../utils/formatters';

interface NavGroup {
  group: string;
  items: { to: string; icon: any; label: string }[];
}

// Module-level cache + sessionStorage so sidebar scroll never resets when pages remount DashboardLayout
const savedSidebarScroll: Record<string, number> = {};

function readSavedScroll(role: string): number {
  if (typeof savedSidebarScroll[role] === 'number') return savedSidebarScroll[role];
  try {
    const raw = sessionStorage.getItem(`hs_sidebar_scroll_${role}`);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeSavedScroll(role: string, top: number) {
  savedSidebarScroll[role] = top;
  try {
    sessionStorage.setItem(`hs_sidebar_scroll_${role}`, String(top));
  } catch {
    // ignore storage quota errors
  }
}

const patientNavGroups: NavGroup[] = [
  {
    group: 'Care Hub',
    items: [
      { to: '/dashboard/patient', icon: LayoutDashboard, label: 'Overview' },
      { to: '/dashboard/patient/find-doctor', icon: Search, label: 'Find a Doctor' },
      { to: '/dashboard/patient/appointments', icon: Calendar, label: 'Appointments' },
      { to: '/dashboard/patient/chat', icon: MessageCircle, label: 'AI Health Chat' },
    ],
  },
  {
    group: 'Health Records',
    items: [
      { to: '/dashboard/patient/timeline', icon: Activity, label: 'Timeline' },
      { to: '/dashboard/patient/labs', icon: FileText, label: 'Lab Results' },
      { to: '/dashboard/patient/insights', icon: Brain, label: 'AI Insights' },
      { to: '/dashboard/patient/documents', icon: Upload, label: 'Documents' },
      { to: '/dashboard/patient/reports', icon: FileBarChart, label: 'Reports' },
    ],
  },
  {
    group: 'Daily Tracking',
    items: [
      { to: '/dashboard/patient/medications', icon: Pill, label: 'Medications' },
      { to: '/dashboard/patient/symptoms', icon: Stethoscope, label: 'Symptoms' },
      { to: '/dashboard/patient/notifications', icon: Bell, label: 'Notifications' },
      { to: '/dashboard/patient/settings', icon: Settings, label: 'Settings' },
    ],
  },
];

const clinicianNavGroups: NavGroup[] = [
  {
    group: 'Practice',
    items: [
      { to: '/dashboard/clinician', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/dashboard/clinician/patients', icon: Users, label: 'Patients' },
      { to: '/dashboard/clinician/appointments', icon: Calendar, label: 'Appointments' },
    ],
  },
  {
    group: 'Intelligence',
    items: [
      { to: '/dashboard/clinician/analytics', icon: TrendingUp, label: 'Analytics' },
      { to: '/dashboard/clinician/chat', icon: MessageCircle, label: 'AI Assistant' },
    ],
  },
  {
    group: 'Account',
    items: [
      { to: '/dashboard/clinician/notifications', icon: Bell, label: 'Notifications' },
      { to: '/dashboard/clinician/settings', icon: Settings, label: 'Settings' },
    ],
  },
];

const adminNavGroups: NavGroup[] = [
  {
    group: 'Overview',
    items: [
      { to: '/dashboard/admin', icon: Server, label: 'Dashboard' },
      { to: '/dashboard/admin/commissions', icon: DollarSign, label: 'Commissions' },
      { to: '/dashboard/admin/contact-messages', icon: Mail, label: 'Inquiries' },
    ],
  },
  {
    group: 'People & Network',
    items: [
      { to: '/dashboard/admin/patients', icon: Users, label: 'Patients' },
      { to: '/dashboard/admin/clinicians', icon: Stethoscope, label: 'Clinicians' },
      { to: '/dashboard/admin/users', icon: Shield, label: 'Users' },
      { to: '/dashboard/admin/facilities', icon: Building, label: 'Facilities' },
    ],
  },
  {
    group: 'Clinical Data',
    items: [
      { to: '/dashboard/admin/medical-records', icon: FileText, label: 'Medical Records' },
      { to: '/dashboard/admin/lab-results', icon: BarChart3, label: 'Lab Results' },
      { to: '/dashboard/admin/documents', icon: Upload, label: 'Documents' },
      { to: '/dashboard/admin/insights', icon: Brain, label: 'AI Insights' },
      { to: '/dashboard/admin/appointments', icon: Calendar, label: 'Appointments' },
      { to: '/dashboard/admin/chat-sessions', icon: MessageCircle, label: 'AI Chat Sessions' },
    ],
  },
  {
    group: 'System',
    items: [
      { to: '/dashboard/admin/notifications', icon: Bell, label: 'Notifications' },
      { to: '/dashboard/admin/settings', icon: Settings, label: 'Settings' },
    ],
  },
];

function getNavGroups(role: string): NavGroup[] {
  if (role === 'patient') return patientNavGroups;
  if (role === 'clinician') return clinicianNavGroups;
  return adminNavGroups;
}

export default function DashboardLayout({ children, role }: { children: React.ReactNode; role: 'patient' | 'clinician' | 'admin' }) {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingAppointments, setPendingAppointments] = useState(0);

  const navRef = useRef<HTMLElement>(null);
  const activeLinkRef = useRef<HTMLAnchorElement>(null);

  // Synchronously restore sidebar scroll position before paint so clicking any item never jumps to top
  useLayoutEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;
    const saved = readSavedScroll(role);
    navEl.scrollTop = saved;

    const activeEl = activeLinkRef.current;
    if (activeEl) {
      const navRect = navEl.getBoundingClientRect();
      const itemRect = activeEl.getBoundingClientRect();
      const isVisible = itemRect.top >= navRect.top + 8 && itemRect.bottom <= navRect.bottom - 8;
      if (!isVisible) {
        activeEl.scrollIntoView({ block: 'nearest', behavior: 'auto' });
        writeSavedScroll(role, navEl.scrollTop);
      }
    }
  }, [role, location.pathname]);

  useEffect(() => {
    const refreshUnread = () => {
      notificationsApi.unreadCount()
        .then((res) => {
          const value = typeof res.data === 'number' ? res.data : Number(res.data?.count || 0);
          setUnreadCount(Number.isFinite(value) ? value : 0);
        })
        .catch(() => setUnreadCount(0));
    };
    refreshUnread();
    if (role === 'clinician') {
      appointmentsApi.pendingCount()
        .then((res) => setPendingAppointments(Number(res.data?.count || 0)))
        .catch(() => setPendingAppointments(0));
    }

    const handleSync = (event: Event) => {
      const custom = event as CustomEvent<{ count?: number }>;
      if (typeof custom.detail?.count === 'number') {
        setUnreadCount(Math.max(0, custom.detail.count));
      } else {
        refreshUnread();
      }
    };
    window.addEventListener(NOTIFICATIONS_SYNC_EVENT, handleSync);
    return () => window.removeEventListener(NOTIFICATIONS_SYNC_EVENT, handleSync);
  }, [location.pathname, role]);

  useEffect(() => onNotification((notification) => {
    setUnreadCount((count) => count + 1);
    if (role === 'clinician' && /appointment/i.test(`${notification.title} ${notification.body || ''}`)) {
      appointmentsApi.pendingCount()
        .then((res) => setPendingAppointments(Number(res.data?.count || 0)))
        .catch(() => {});
    }
    toast(notification.title, { id: notification.id });
  }), [role]);

  const navGroups = getNavGroups(role);
  const allLinks = navGroups.flatMap((g) => g.items);
  const portalName = t(role === 'patient' ? 'dashboardNav.patientPortal' : role === 'clinician' ? 'dashboardNav.clinicianPortal' : 'dashboardNav.adminPanel');
  const navLabelKeys: Record<string, string> = {
    Overview: 'dashboardNav.overview',
    Dashboard: 'dashboardNav.dashboard',
    'AI Health Chat': 'dashboardNav.aiHealthChat',
    Patients: 'dashboardNav.patients',
    Analytics: 'dashboardNav.analytics',
    Timeline: 'dashboardNav.timeline',
    'Lab Results': 'dashboardNav.labResults',
    'AI Insights': 'dashboardNav.aiInsights',
    'AI Assistant': 'dashboardNav.aiAssistant',
    Documents: 'dashboardNav.documents',
    Appointments: 'dashboardNav.appointments',
    Medications: 'dashboardNav.medications',
    Symptoms: 'dashboardNav.symptoms',
    Reports: 'dashboardNav.reports',
    Notifications: 'dashboardNav.notifications',
    Settings: 'dashboardNav.settings',
    Users: 'dashboardNav.users',
    Clinicians: 'dashboardNav.clinicians',
    Facilities: 'dashboardNav.facilities',
    'Medical Records': 'dashboardNav.medicalRecords',
    'AI Chat Sessions': 'dashboardNav.aiChatSessions',
  };

  const displayName =
    user?.patient?.fullName ||
    user?.clinician?.fullName ||
    user?.email?.split('@')[0] ||
    'User';

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const notifLink = `/dashboard/${role}/notifications`;
  const chatLink = `/dashboard/${role}/chat`;
  const chatTitle = role === 'patient' ? t('dashboardNav.aiHealthChat') : t('dashboardNav.aiAssistant');
  const activeNavItem = allLinks.find((l) => l.to === location.pathname);

  return (
    <div className="min-h-[100dvh] bg-[#edf1f5] flex overflow-x-clip">
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Refined Architectural Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 start-0 z-50 h-[100dvh] w-[min(272px,84vw)] lg:w-[256px] bg-[#f7f9fb] border-e border-slate-200/90 flex flex-col shrink-0 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full lg:translate-x-0 lg:rtl:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center px-5 border-b border-slate-200/80 bg-white shrink-0">
          <Link to="/" className="flex items-center gap-2.5 group" onClick={() => setSidebarOpen(false)}>
            <span className="w-8 h-8 rounded-lg bg-[#0f766e] flex items-center justify-center shadow-sm">
              <HeartPulse className="w-4 h-4 text-white" />
            </span>
            <div>
              <div className="font-display text-[15px] font-extrabold tracking-tight text-slate-900 leading-none">
                Health<span className="text-[#0f766e]">Sphere</span>
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mt-0.5">
                {portalName}
              </div>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="lg:hidden ms-auto p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grouped Navigation — scroll position persisted across route transitions */}
        <nav
          ref={navRef}
          onScroll={(e) => writeSavedScroll(role, e.currentTarget.scrollTop)}
          className="flex-1 px-3 py-4 space-y-5 overflow-y-auto"
        >
          {navGroups.map((group) => (
            <div key={group.group}>
              <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.11em] text-slate-400">
                {group.group}
              </div>
              <div className="space-y-0.5">
                {group.items.map((link) => {
                  const isActive = location.pathname === link.to;
                  const badge = role === 'clinician' && link.to === '/dashboard/clinician/appointments' ? pendingAppointments : 0;
                  return (
                    <Link
                      key={link.to}
                      ref={isActive ? activeLinkRef : undefined}
                      to={link.to}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => {
                        if (navRef.current) {
                          writeSavedScroll(role, navRef.current.scrollTop);
                        }
                        setSidebarOpen(false);
                      }}
                      className={`relative group flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-colors duration-150 ${
                        isActive
                          ? 'bg-white text-slate-900 font-semibold border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                          : 'text-slate-600 font-medium border border-transparent hover:bg-slate-200/55 hover:text-slate-900'
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute start-0 top-1.5 bottom-1.5 w-[3px] rounded-e-full bg-[#0f766e]"
                        />
                      )}
                      <link.icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isActive ? 'text-[#0f766e]' : 'text-slate-400 group-hover:text-slate-700'
                        }`}
                      />
                      <span className="flex-1 truncate">
                        {t(navLabelKeys[link.label] || link.label, { defaultValue: link.label })}
                      </span>
                      {badge > 0 && (
                        <span className="min-w-5 h-5 px-1.5 bg-rose-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-metric">
                          {badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Compact Profile Footer */}
        <div className="p-3 border-t border-slate-200/80 bg-white shrink-0">
          <div className="flex items-center gap-2.5 p-1.5 rounded-xl">
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-lg bg-[#0f766e] flex items-center justify-center text-white text-xs font-bold">
                {initials}
              </div>
              <span className="absolute -bottom-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">{displayName}</div>
              <div className="text-[11px] text-slate-500 capitalize">{role}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label={t('dashboardNav.signOut')}
              title={t('dashboardNav.signOut')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Solid Top Bar */}
        <header className="min-h-16 bg-white border-b border-slate-200/90 flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 lg:px-8 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shrink-0"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-4 h-4" />
            </button>
            {activeNavItem && (
              <span className="sm:hidden text-sm font-semibold text-slate-900 truncate">
                {t(navLabelKeys[activeNavItem.label] || activeNavItem.label, { defaultValue: activeNavItem.label })}
              </span>
            )}
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 border border-slate-200/80 px-2.5 py-1 font-semibold text-slate-700 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0f766e]" />
                {portalName}
              </span>
              {activeNavItem && (
                <>
                  <span className="text-slate-300">/</span>
                  <span className="font-semibold text-slate-900 truncate">
                    {t(navLabelKeys[activeNavItem.label] || activeNavItem.label, { defaultValue: activeNavItem.label })}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSwitcher />
            <Link
              to={notifLink}
              aria-label={t('dashboardNav.notifications')}
              title={t('dashboardNav.notifications')}
              className="relative p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -end-1 min-w-4 h-4 px-1 bg-rose-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white tabular-metric">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link
              to={chatLink}
              aria-label={chatTitle}
              title={chatTitle}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#0f766e] text-white hover:bg-[#115e59] transition-colors text-xs font-semibold shadow-sm"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{chatTitle}</span>
            </Link>
          </div>
        </header>

        {/* Main Scrollable Canvas */}
        <main className="flex-1 p-3 sm:p-5 lg:p-8 overflow-y-auto overflow-x-clip">
          <div className="max-w-[1440px] 2xl:max-w-[1600px] mx-auto w-full min-w-0">
            <ErrorBoundary level="section">{children}</ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
