import { Link, useParams } from 'react-router-dom';
import { Shield, FileText, Lock, ArrowLeft, CheckCircle } from 'lucide-react';

const TOPICS: Record<
  string,
  {
    eyebrow: string;
    title: string;
    summary: string;
    icon: typeof Shield;
    sections: { heading: string; body: string }[];
  }
> = {
  privacy: {
    eyebrow: 'Legal & Trust',
    title: 'Privacy Policy',
    summary: 'How HealthSphere collects, protects, and gives patients full ownership over their medical information.',
    icon: Lock,
    sections: [
      {
        heading: 'Patient-Controlled Data Access',
        body: 'Patients decide which hospitals, laboratories, and clinics can view their unified medical timeline. Consent permissions can be granted or revoked at any time from Settings, taking effect immediately.',
      },
      {
        heading: 'Data Encryption & Storage',
        body: 'All medical records, lab results, uploaded documents, and clinical messages are transmitted over TLS and stored with strict role-based access control and audit logging.',
      },
      {
        heading: 'AI Processing Transparency',
        body: 'AI insights, OCR extraction, and chat summaries are generated solely to assist patients and clinicians in understanding health records and are never sold to third parties.',
      },
    ],
  },
  terms: {
    eyebrow: 'Legal & Trust',
    title: 'Terms of Service',
    summary: 'Guidelines for using the HealthSphere Unified Health Intelligence Platform.',
    icon: FileText,
    sections: [
      {
        heading: 'Assistive Clinical Intelligence',
        body: 'HealthSphere provides longitudinal record aggregation, trend visualizations, and AI-assisted summaries. Automated insights are informational tools and do not replace professional medical judgment or emergency care.',
      },
      {
        heading: 'Account Responsibilities',
        body: 'Users are responsible for safeguarding their login credentials and maintaining accurate profile information. Clinicians and administrators must access patient data strictly within authorized care relationships.',
      },
      {
        heading: 'Service Availability',
        body: 'We maintain continuous platform monitoring and regular backups to support reliable access for patients and healthcare organizations.',
      },
    ],
  },
  hipaa: {
    eyebrow: 'Healthcare Compliance',
    title: 'HIPAA Compliance & Security',
    summary: 'Security safeguards engineered for sensitive clinical records and multi-facility interoperability.',
    icon: Shield,
    sections: [
      {
        heading: 'Role-Based Access Control (RBAC)',
        body: 'Separate portals and strict API authorization guards ensure patients, clinicians, and administrators only view and modify records authorized for their role.',
      },
      {
        heading: 'Auditability & Consent Trails',
        body: 'Facility data-sharing permissions, document digitization actions, and clinical updates are tracked to support institutional compliance reviews.',
      },
      {
        heading: 'Secure Document Digitization',
        body: 'Uploaded PDFs and medical scans are processed through authenticated endpoints with strict file-type validation and controlled access.',
      },
    ],
  },
  security: {
    eyebrow: 'Platform Architecture',
    title: 'Enterprise Security',
    summary: 'Defense-in-depth protections built across every layer of HealthSphere.',
    icon: Shield,
    sections: [
      {
        heading: 'Authentication & Session Protection',
        body: 'Short-lived JWT access tokens paired with rotating refresh tokens, hashed passwords, and rate-limited authentication endpoints protect every account.',
      },
      {
        heading: 'API Hardening',
        body: 'Strict request validation, HTTP security headers (Helmet), CORS allowlists, and throttling guard all REST and real-time WebSocket endpoints.',
      },
      {
        heading: 'Patient Consent Enforcement',
        body: 'Granular per-facility consent settings empower patients to control record sharing across their care network.',
      },
    ],
  },
  'api-docs': {
    eyebrow: 'Developer Platform',
    title: 'API Documentation',
    summary: 'RESTful and real-time interfaces powering HealthSphere integrations.',
    icon: FileText,
    sections: [
      {
        heading: 'Interactive OpenAPI / Swagger Reference',
        body: 'The live HealthSphere API exposes interactive OpenAPI documentation at /api/docs on the backend server, covering Auth, Patients, Clinicians, Labs, Documents/OCR, AI Assistant, Appointments, and Admin resources.',
      },
      {
        heading: 'Standards-Aligned Data Models',
        body: 'HealthSphere normalizes multi-facility medical records, lab biomarkers, medications, symptoms, and documents into a consistent timeline schema suitable for HL7/FHIR integration workflows.',
      },
      {
        heading: 'Need Sandbox Access?',
        body: 'Reach out via our Contact page to request integration credentials or custom EHR connector guidance.',
      },
    ],
  },
  careers: {
    eyebrow: 'Join HealthSphere',
    title: 'Careers at HealthSphere',
    summary: 'Help us turn fragmented medical records into clear, life-improving health intelligence.',
    icon: CheckCircle,
    sections: [
      {
        heading: 'Engineering & Clinical AI',
        body: 'We welcome full-stack engineers, healthcare interoperability specialists, and applied ML researchers passionate about accessible digital health.',
      },
      {
        heading: 'How to Apply',
        body: 'Introduce yourself through our Contact page with your background and areas of interest, and our team will respond promptly.',
      },
    ],
  },
  blog: {
    eyebrow: 'Insights & Updates',
    title: 'HealthSphere Journal',
    summary: 'Product releases, interoperability engineering notes, and patient-centered design stories.',
    icon: FileText,
    sections: [
      {
        heading: 'Unifying Longitudinal Lab Trends Across Facilities',
        body: 'Learn how HealthSphere normalizes lab units, reference thresholds, and timestamps so clinicians and patients can spot meaningful biomarker changes earlier.',
      },
      {
        heading: 'Digitizing Legacy Paper Records with OCR',
        body: 'How automated text extraction turns scanned prescriptions and diagnostic PDFs into searchable timeline entries in seconds.',
      },
    ],
  },
};

const NAV_TOPICS = [
  { key: 'security', label: 'Security' },
  { key: 'api-docs', label: 'API Docs' },
  { key: 'privacy', label: 'Privacy Policy' },
  { key: 'terms', label: 'Terms of Service' },
  { key: 'hipaa', label: 'HIPAA' },
  { key: 'careers', label: 'Careers' },
  { key: 'blog', label: 'Journal' },
];

export default function LegalInfoPage() {
  const { topic = 'privacy' } = useParams<{ topic: string }>();
  const activeKey = TOPICS[topic] ? topic : 'privacy';
  const data = TOPICS[activeKey];
  const Icon = data.icon;

  return (
    <div className="pt-16">
      <section className="relative overflow-hidden border-b border-slate-200/75 bg-luminous-mesh py-16">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-clinical-dots opacity-50" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </Link>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[#0f766e] flex items-center justify-center shadow-sm">
              <Icon className="w-5 h-5 text-white" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">
              {data.eyebrow}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">{data.title}</h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-2xl">{data.summary}</p>

          <div className="mt-6 flex flex-wrap gap-1.5">
            {NAV_TOPICS.map((item) => (
              <Link
                key={item.key}
                to={`/legal/${item.key}`}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  activeKey === item.key
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200/80 hover:border-teal-500/40 hover:text-teal-800'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12 bg-[#f6f8f9]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          {data.sections.map((section, idx) => (
            <div key={idx} className="card">
              <h2 className="font-display text-lg font-bold text-ink-900 mb-2">{section.heading}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{section.body}</p>
            </div>
          ))}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link to="/contact" className="btn-primary text-xs">
              Contact Our Team
            </Link>
            <Link to="/login" className="btn-secondary text-xs">
              Try Live Demo
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
