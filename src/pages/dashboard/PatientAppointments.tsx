import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import SelectField from '../../components/form/SelectField';
import { useAuth } from '../../contexts/AuthContext';
import { appointmentsApi, cliniciansApi } from '../../api/endpoints';
import { onAppointmentStatus } from '../../lib/socket';
import {
  Calendar,
  Clock,
  User,
  Plus,
  CheckCircle,
  XCircle,
  X,
  AlertTriangle,
  Search,
  Video,
  MapPin,
  ExternalLink,
  Star,
} from 'lucide-react';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';

function extractItems(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

export default function PatientAppointments() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const patientId = user?.patient?.id;
  const [appointments, setAppointments] = useState<any[]>([]);
  const [clinicians, setClinicians] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [showBook, setShowBook] = useState(false);
  const [bookForm, setBookForm] = useState({
    clinicianId: '',
    scheduledAt: '',
    reason: '',
    notes: '',
    isVirtual: true,
  });
  const [booking, setBooking] = useState(false);
  const [booked, setBooked] = useState(false);

  // Review modal state
  const [reviewApt, setReviewApt] = useState<any>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadAppointments = async () => {
    setLoading(true);
    setError('');
    try {
      const [appointmentsRes, cliniciansRes] = await Promise.all([
        appointmentsApi.list(),
        cliniciansApi.list({ acceptingOnly: true }),
      ]);
      setAppointments(extractItems(appointmentsRes.data));
      setClinicians(extractItems(cliniciansRes.data));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, [patientId, reloadKey, t]);

  useEffect(() => onAppointmentStatus(() => {
    appointmentsApi.list()
      .then((res) => setAppointments(extractItems(res.data)))
      .catch(() => {});
  }), []);

  const selectedClinicianObj = clinicians.find((c) => c.id === bookForm.clinicianId);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.clinicianId) {
      setError(t('coverage.appointments.selectClinician'));
      return;
    }
    setBooking(true);
    setError('');
    try {
      await appointmentsApi.create({
        clinicianId: bookForm.clinicianId,
        scheduledAt: new Date(bookForm.scheduledAt).toISOString(),
        reason: bookForm.reason,
        notes: bookForm.notes,
        isVirtual: bookForm.isVirtual,
      });
      setBooked(true);
      setShowBook(false);
      setBookForm({ clinicianId: '', scheduledAt: '', reason: '', notes: '', isVirtual: true });
      await loadAppointments();
    } catch (err: any) {
      setError(err?.response?.data?.message || (err instanceof Error ? err.message : t('errors.sectionTitle')));
    } finally {
      setBooking(false);
    }
  };

  const handleCancel = async (id: string) => {
    setError('');
    try {
      const res = await appointmentsApi.update(id, { status: 'cancelled' });
      setAppointments((prev) =>
        prev.map((apt) => (apt.id === id ? { ...apt, ...res.data } : apt)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewApt) return;
    setSubmittingReview(true);
    try {
      await cliniciansApi.addReview(reviewApt.clinicianId, {
        rating: reviewRating,
        comment: reviewComment.trim() || undefined,
        appointmentId: reviewApt.id,
      });
      toast.success('Thank you for rating your clinician!');
      setReviewApt(null);
      setReviewComment('');
      setReviewRating(5);
      await loadAppointments();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Unable to submit review.');
    } finally {
      setSubmittingReview(false);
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
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || ''}`}>
        {t(`coverage.appointments.status.${status}`, { defaultValue: status })}
      </span>
    );
  };

  const visibleAppointments = appointments.filter(
    (apt) => !apt.patientId || apt.patientId === patientId,
  );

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
          title={t('pages.appointments.title')}
          subtitle={t('pages.appointments.description')}
          actions={
            <div className="flex flex-wrap gap-2">
              <Link to="/dashboard/patient/find-doctor" className="btn-secondary text-sm !py-2.5 flex items-center gap-2">
                <Search className="w-4 h-4" /> Smart Doctor Match
              </Link>
              <button onClick={() => setShowBook(true)} className="btn-primary text-sm !py-2.5 flex items-center gap-2">
                <Plus className="w-4 h-4" /> {t('pages.appointments.book')}
              </button>
            </div>
          }
        />

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl flex items-center justify-between gap-3">
            <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {error}</span>
            <button onClick={() => setReloadKey((key) => key + 1)} className="text-xs underline">{t('common.tryAgain')}</button>
          </div>
        )}

        {booked && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-green-700 text-sm">
              <CheckCircle className="w-5 h-5" /> {t('coverage.appointments.booked')}
            </div>
            <button type="button" aria-label={t('common.close')} onClick={() => setBooked(false)} className="p-1 rounded-lg hover:bg-green-100">
              <X className="w-4 h-4 text-green-600" />
            </button>
          </div>
        )}

        {/* Quick Book modal */}
        {showBook && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
            <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-900">{t('coverage.appointments.bookTitle')}</h2>
                <button type="button" aria-label={t('common.close')} onClick={() => setShowBook(false)} className="p-1 rounded-lg hover:bg-slate-100">
                  <X className="w-5 h-5 text-slate-500 hover:text-slate-700" />
                </button>
              </div>
              <form onSubmit={handleBook} className="space-y-4">
                <div>
                  <label id="book-clinician-label" className="block text-sm font-medium text-slate-700 mb-1">{t('coverage.appointments.clinician')}</label>
                  <SelectField
                    labelId="book-clinician-label"
                    value={bookForm.clinicianId}
                    onChange={(clinicianId) => setBookForm({ ...bookForm, clinicianId })}
                    required
                    options={[
                      { value: '', label: t('coverage.appointments.selectClinician') },
                      ...clinicians.map((clinician) => ({
                        value: clinician.id,
                        label: `${clinician.fullName} — ${clinician.specialty}${clinician.city ? ` (${clinician.city})` : ''} · ${clinician.currency || 'PKR'} ${Number(clinician.consultationFee || 0).toLocaleString()}`,
                      })),
                    ]}
                  />
                </div>

                {selectedClinicianObj?.billing && (
                  <div className="bg-teal-50 border border-teal-100 rounded-xl p-3 text-xs space-y-1">
                    <div className="flex justify-between font-semibold text-teal-900">
                      <span>Consultation Fee</span>
                      <span>{selectedClinicianObj.billing.currency} {Number(selectedClinicianObj.billing.consultationFee).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-teal-700">
                      <span>Platform Commission ({selectedClinicianObj.billing.platformCommissionRate}%)</span>
                      <span>{selectedClinicianObj.billing.currency} {Number(selectedClinicianObj.billing.platformCommissionAmount).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-teal-700">
                      <span>Doctor Net Payout</span>
                      <span>{selectedClinicianObj.billing.currency} {Number(selectedClinicianObj.billing.clinicianPayoutAmount).toLocaleString()}</span>
                    </div>
                  </div>
                )}

                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bookForm.isVirtual}
                    onChange={(e) => setBookForm({ ...bookForm, isVirtual: e.target.checked })}
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  Virtual Video Consultation (auto-generates meeting link)
                </label>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{t('coverage.appointments.dateTime')}</label>
                  <input
                    type="datetime-local"
                    className="input-field"
                    value={bookForm.scheduledAt}
                    onChange={(e) => setBookForm({ ...bookForm, scheduledAt: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{t('coverage.appointments.reason')}</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder={t('coverage.appointments.reasonPlaceholder')}
                    value={bookForm.reason}
                    onChange={(e) => setBookForm({ ...bookForm, reason: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{t('coverage.appointments.notes')}</label>
                  <textarea
                    className="input-field resize-none"
                    rows={2}
                    placeholder={t('coverage.appointments.notesPlaceholder')}
                    value={bookForm.notes}
                    onChange={(e) => setBookForm({ ...bookForm, notes: e.target.value })}
                  />
                </div>
                <button type="submit" disabled={booking} className="btn-primary w-full disabled:opacity-50">
                  {booking ? t('coverage.appointments.booking') : t('coverage.appointments.confirm')}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Rate Doctor Modal */}
        {reviewApt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-900">Rate {reviewApt.clinician?.fullName}</h2>
                <button type="button" aria-label={t('common.close')} onClick={() => setReviewApt(null)} className="p-1 rounded-lg hover:bg-slate-100">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setReviewRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-sm font-semibold text-slate-700 ml-2">{reviewRating} / 5</span>
                </div>
                <textarea
                  rows={3}
                  className="input-field resize-none"
                  placeholder="Share your consultation experience..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                />
                <button type="submit" disabled={submittingReview} className="btn-primary w-full disabled:opacity-50">
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Appointments list */}
        <div className="space-y-3">
          {visibleAppointments.map((apt) => (
            <div key={apt.id} className="rounded-2xl border border-slate-200/90 bg-white shadow-surface p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center shrink-0">
                    {apt.isVirtual ? <Video className="w-5 h-5 text-indigo-600" /> : <Calendar className="w-5 h-5 text-teal-600" />}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{apt.reason || t('pages.appointments.title')}</h3>
                      {apt.bookingReference && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {apt.bookingReference}
                        </span>
                      )}
                      {apt.matchScore != null && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 font-medium">
                          {apt.matchScore}% Match
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(apt.scheduledAt).toLocaleDateString(i18n.language.startsWith('ur') ? 'ur-PK' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(apt.scheduledAt).toLocaleTimeString(i18n.language.startsWith('ur') ? 'ur-PK' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {apt.clinician?.fullName || t('coverage.appointments.clinician')}
                      </span>
                      {apt.clinician?.specialty && <span className="font-medium text-teal-700">{apt.clinician.specialty}</span>}
                      {apt.clinician?.city && (
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {apt.clinician.city}</span>
                      )}
                    </div>

                    {/* Fee & Commission Row */}
                    {Number(apt.consultationFee) > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 bg-slate-50 rounded-lg px-2.5 py-1.5">
                        <span>Fee: <strong>{apt.currency} {Number(apt.consultationFee).toLocaleString()}</strong></span>
                        <span>·</span>
                        <span>Platform Commission ({apt.platformCommissionRate}%): <strong>{apt.currency} {Number(apt.platformCommissionAmount || 0).toLocaleString()}</strong></span>
                        <span>·</span>
                        <span className="capitalize">Settlement: <strong>{apt.paymentStatus || 'pending'}</strong></span>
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
                        <Video className="w-3.5 h-3.5" /> Join Virtual Consultation <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    {apt.notes && <p className="text-xs text-slate-500">{apt.notes}</p>}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {statusBadge(apt.status)}
                  {apt.status === 'completed' && !apt.review && (
                    <button
                      onClick={() => setReviewApt(apt)}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 text-xs font-medium flex items-center gap-1"
                    >
                      <Star className="w-3.5 h-3.5" /> Rate
                    </button>
                  )}
                  {apt.review && (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-semibold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {apt.review.rating}/5
                    </span>
                  )}
                  {(apt.status === 'requested' || apt.status === 'confirmed') && (
                    <button
                      onClick={() => handleCancel(apt.id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors"
                      title={t('coverage.appointments.cancel')}
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {visibleAppointments.length === 0 && !error && (
          <div className="text-center py-16">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 mb-4">{t('coverage.appointments.empty')}</p>
            <Link to="/dashboard/patient/find-doctor" className="btn-primary text-sm inline-flex items-center gap-2">
              <Search className="w-4 h-4" /> Find & Match a Doctor
            </Link>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
