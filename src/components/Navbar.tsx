import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { HeartPulse, Menu, X, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { t } = useTranslation();
  const isDashboard = location.pathname.startsWith('/dashboard');

  if (isDashboard) return null;

  const navLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/features', label: t('nav.features') },
    { to: '/how-it-works', label: t('nav.howItWorks') },
    { to: '/pricing', label: t('footer.pricing') },
    { to: '/about', label: t('footer.about') },
    { to: '/contact', label: t('nav.contact') },
  ];

  return (
    <nav className="fixed top-0 inset-x-0 z-50 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Luminous Brand Mark */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <span className="w-9 h-9 rounded-xl bg-[#0f766e] flex items-center justify-center shadow-sm shadow-teal-600/25 group-hover:scale-105 transition-transform">
              <HeartPulse className="w-5 h-5 text-white" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
              Health<span className="text-teal-600">Sphere</span>
            </span>
          </Link>

          {/* Desktop Centered Pill Track */}
          <div className="hidden lg:flex items-center gap-0.5 rounded-full border border-slate-200/80 bg-slate-100/75 p-1">
            {navLinks.map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
                    active
                      ? 'bg-white text-teal-800 font-semibold shadow-sm ring-1 ring-teal-500/15'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher />
            {isAuthenticated ? (
              <>
                <Link
                  to={`/dashboard/${user?.role || 'patient'}`}
                  className="btn-primary !px-4 !py-2 text-xs"
                >
                  {t('nav.dashboard')} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button type="button" onClick={logout} className="btn-ghost text-xs">
                  {t('nav.logout')}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost text-xs font-semibold">
                  {t('nav.login')}
                </Link>
                <Link to="/login" className="btn-primary !px-4 !py-2 text-xs">
                  {t('nav.getStarted')} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button
            type="button"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2 rounded-xl border border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50"
            onClick={() => setOpen(!open)}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile drawer */}
        {open && (
          <div className="lg:hidden pb-5 pt-3 border-t border-slate-200/75 space-y-1">
            {navLinks.map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setOpen(false)}
                  className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-teal-50 text-teal-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="pt-3 mt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <LanguageSwitcher className="me-auto" />
              {isAuthenticated ? (
                <>
                  <Link
                    to={`/dashboard/${user?.role || 'patient'}`}
                    className="btn-primary text-xs !px-4 !py-2"
                    onClick={() => setOpen(false)}
                  >
                    {t('nav.dashboard')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => { logout(); setOpen(false); }}
                    className="btn-ghost text-xs"
                  >
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="btn-secondary text-xs !px-4 !py-2"
                    onClick={() => setOpen(false)}
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/login"
                    className="btn-primary text-xs !px-4 !py-2"
                    onClick={() => setOpen(false)}
                  >
                    {t('nav.getStarted')}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
