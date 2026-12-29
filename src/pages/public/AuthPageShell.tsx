import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { HeartPulse } from 'lucide-react';
import { motion } from 'framer-motion';
import LanguageSwitcher from '../../components/LanguageSwitcher';

/** Centered luminous daylight layout shared by password recovery pages. */
export default function AuthPageShell({ title, description, children }: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-luminous-mesh bg-clinical-dots px-4 pt-20 pb-8 sm:p-6">
      <div className="absolute end-4 top-4 z-50">
        <LanguageSwitcher />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md rounded-3xl border border-slate-200/85 bg-white p-7 sm:p-8 shadow-elevated"
      >
        <div className="text-center mb-7">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#0f766e] flex items-center justify-center shadow-sm">
              <HeartPulse className="w-5 h-5 text-white" />
            </span>
            <span className="font-display text-lg font-extrabold text-slate-900">
              Health<span className="text-teal-600">Sphere</span>
            </span>
          </Link>
        </div>
        <h2 className="font-display text-2xl font-bold text-slate-900 mb-1.5">{title}</h2>
        <p className="text-sm text-slate-500 mb-6">{description}</p>
        {children}
      </motion.div>
    </div>
  );
}
