import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import SelectField from '../../components/form/SelectField';
import { appointmentsApi } from '../../api/endpoints';
import { onAppointmentStatus } from '../../lib/socket';
import {
  Calendar,
  Clock,
  User,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Filter,
  Video,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { useTranslation } from 'react-i18next';

function extractItems(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

export default function ClinicianAppointments() {
  const { t, i18n } = useTranslation();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState('');

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await appointmentsApi.list();
      setAppointments(extractItems(res.data));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => onAppointmentStatus(() => { load(true).catch(() => {}); }), []);

  const updateStatus = async (id: string, status: 'confirmed' | 'cancelled' | 'completed' | 'no_show') => {
    setUpdatingId(id);
    setError('');
    try {
      const res = await appointmentsApi.update(id, { status });
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, ...res.data } : a)));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
    } finally {
      setUpdatingId('');
    }
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      confirmed: 'bg-green-100 text-green-700',
      requested: 'bg-yellow-100 text-yellow-700',
      completed: 'bg-blue-100 text-blue-700',
      cancelled: 'bg-red-100 text-red-700',
      no_show: 'bg-slate-100 text-slate-700',
    };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-slate-100 text-slate-700'}`}>{status}</span>;
  };

  const filtered = filter === 'all' ? appointments : appointments.filter((a) => a.status === filter);
  const pendingCount = appointments.filter((a) => a.status === 'requested').length;

  if (loading) {
    return <DashboardLayout role="clinician"><LoadingSkeleton variant="list" rows={5} /></DashboardLayout>;
  }

  return (
    <DashboardLayout role="clinician">
      <div className="space-y-6">
        <DashboardPageHero
          title="Appointments"
          subtitle="Review patient requests, virtual rooms, matched symptoms, and consultation payouts."
          actions={<div className="flex w-full flex-wrap items-center gap-3">
            <div className="px-3 py-2 rounded-xl bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm font-medium">
              Pending: {pendingCount}
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <SelectField
                ariaLabel="Filter appointments"
                value={filter}
                onChange={setFilter}
                containerClassName="w-full sm:w-[240px]"
                className="!py-2 !pl-3 !pr-3 text-sm"
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'requested', label: 'Requested' },
                  { value: 'confirmed', label: 'Confirmed' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'cancelled', label: 'Cancelled' },
                  { value: 'no_show', label: 'No Show' },
                ]}
              />
            </div>
          </div>}
        />

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> {error}
          </div>
        )}

        <div className="space-y-3">
          {filtered.map((apt) => (
            <div key={apt.id} className="rounded-2xl border border-slate-200/90 bg-white shadow-surface p-5">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center shrink-0">
                    {apt.isVirtual ? <Video className="w-5 h-5 text-indigo-600" /> : <Calendar className="w-5 h-5 text-teal-600" />}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{apt.reason || 'Appointment request'}</h3>
                      {apt.bookingReference && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {apt.bookingReference}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><User className="w-3 h-3" />{apt.patient?.fullName || 'Patient'}</span>
                      {(apt.patientLocation || apt.patient?.city) && (
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{apt.patientLocation || apt.patient?.city}</span>
                      )}
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{new Date(apt.scheduledAt).toLocaleDateString(i18n.language.startsWith('ur') ? 'ur-PK' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(apt.scheduledAt).toLocaleTimeString(i18n.language.startsWith('ur') ? 'ur-PK' : 'en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>

                    {Number(apt.consultationFee) > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] bg-teal-50/60 text-teal-900 rounded-lg px-2.5 py-1.5">
                        <span>Gross: <strong>{apt.currency} {Number(apt.consultationFee).toLocaleString()}</strong></span>
                        <span>·</span>
                        <span>Commission ({apt.platformCommissionRate}%): <strong>-{apt.currency} {Number(apt.platformCommissionAmount || 0).toLocaleString()}</strong></span>
                        <span>·</span>
                        <span className="text-emerald-700 font-bold">Your Payout: {apt.currency} {Number(apt.clinicianPayoutAmount || 0).toLocaleString()}</span>
                        {apt.commission?.status && (
                          <span className="px-1.5 py-0.5 rounded bg-white text-[10px] uppercase font-semibold">
                            {apt.commission.status}
                          </span>
                        )}
                      </div>
                    )}

                    {apt.symptoms?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {apt.symptoms.map((sym: string, idx: number) => (
                          <span key={idx} className="px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 text-[11px]">
                            {sym}
                          </span>
                        ))}
                      </div>
                    )}

                    {apt.meetLink && apt.status !== 'cancelled' && (
                      <a
                        href={apt.meetLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        <Video className="w-3.5 h-3.5" /> Open Virtual Room <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    {apt.notes && <p className="text-xs text-slate-500">{apt.notes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  {statusBadge(apt.status)}
                  {apt.status === 'requested' && (
                    <>
                      <button
                        disabled={updatingId === apt.id}
                        onClick={() => updateStatus(apt.id, 'confirmed')}
                        className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-medium hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Accept
                      </button>
                      <button
                        disabled={updatingId === apt.id}
                        onClick={() => updateStatus(apt.id, 'cancelled')}
                        className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-medium hover:bg-red-100 disabled:opacity-50 flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {apt.status === 'confirmed' && (
                    <>
                      <button
                        disabled={updatingId === apt.id}
                        onClick={() => updateStatus(apt.id, 'completed')}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 disabled:opacity-50"
                      >
                        Mark Complete
                      </button>
                      <button
                        disabled={updatingId === apt.id}
                        onClick={() => updateStatus(apt.id, 'no_show')}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 disabled:opacity-50"
                      >
                        No Show
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {filtered.length === 0 && !error && (
          <div className="text-center py-16">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No appointments found.</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
