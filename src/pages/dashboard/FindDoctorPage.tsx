import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import SelectField from '../../components/form/SelectField';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { appointmentsApi, cliniciansApi } from '../../api/endpoints';
import {
  AlertTriangle,
  Award,
  Building,
  Calendar,
  CheckCircle,
  DollarSign,
  ExternalLink,
  MapPin,
  Search,
  Sparkles,
  Star,
  Stethoscope,
  Video,
  X,
  Zap,
  Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function FindDoctorPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [meta, setMeta] = useState<any>(null);
  const [matchResult, setMatchResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState('');

  // Match filters (all populated from live API/DB metadata, zero hardcoded lists)
  const [symptomText, setSymptomText] = useState(searchParams.get('symptoms') || '');
  const [specialty, setSpecialty] = useState(searchParams.get('specialty') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [maxFee, setMaxFee] = useState<string>('');
  const [consultationMode, setConsultationMode] = useState<'any' | 'in_person' | 'virtual'>('any');
  const [sortBy, setSortBy] = useState<'match' | 'fee_asc' | 'fee_desc' | 'rating' | 'distance' | 'experience'>('match');
  const [strictBudget, setStrictBudget] = useState(false);

  // Direct booking modal & live slot state
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [slotDate, setSlotDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState<any[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookDate, setBookDate] = useState('');
  const [bookVirtual, setBookVirtual] = useState(true);
  const [bookReason, setBookReason] = useState('');
  const [bookNotes, setBookNotes] = useState('');
  const [booking, setBooking] = useState(false);
  const [autoBooking, setAutoBooking] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);

  const runMatch = async (overrides?: Partial<{
    symptomText: string;
    specialty: string;
    location: string;
    maxFee: string;
    consultationMode: 'any' | 'in_person' | 'virtual';
    sortBy: 'match' | 'fee_asc' | 'fee_desc' | 'rating' | 'distance' | 'experience';
    strictBudget: boolean;
  }>) => {
    setMatching(true);
    setError('');
    const sText = overrides?.symptomText ?? symptomText;
    const spec = overrides?.specialty ?? specialty;
    const loc = overrides?.location ?? location;
    const mFee = overrides?.maxFee ?? maxFee;
    const mode = overrides?.consultationMode ?? consultationMode;
    const sort = overrides?.sortBy ?? sortBy;
    const strict = overrides?.strictBudget ?? strictBudget;

    try {
      const payload: any = {
        consultationMode: mode,
        sortBy: sort,
        useMyProfile: true,
        strictBudget: strict,
      };
      if (sText.trim()) payload.symptomText = sText.trim();
      if (spec.trim()) payload.specialty = spec.trim();
      if (loc.trim()) payload.location = loc.trim();
      if (mFee.trim() && Number.isFinite(Number(mFee))) payload.maxFee = Number(mFee);

      const res = await cliniciansApi.match(payload);
      setMatchResult(res.data);
      if (!loc && res.data?.patientProfileHints?.city) {
        setLocation(res.data.patientProfileHints.city);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Unable to match doctors right now.');
    } finally {
      setMatching(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const metaRes = await cliniciansApi.metadata();
        if (active) setMeta(metaRes.data);
      } catch {
        // Metadata load failure will surface on match
      }
      if (active) {
        await runMatch();
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const loadDoctorSlots = async (clinicianId: string, dateStr: string) => {
    setLoadingSlots(true);
    try {
      const res = await cliniciansApi.slots(clinicianId, dateStr);
      const slots = res.data?.slots || [];
      setAvailableSlots(slots);
      const firstOpen = slots.find((s: any) => s.available);
      if (firstOpen) setBookDate(firstOpen.start);
    } catch {
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const openBookModal = (doc: any) => {
    setSelectedDoctor(doc);
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const dateStr = tomorrow.toISOString().slice(0, 10);
    setSlotDate(dateStr);
    tomorrow.setUTCHours(10, 0, 0, 0);
    setBookDate(tomorrow.toISOString());
    loadDoctorSlots(doc.id, dateStr);
    setBookVirtual(
      consultationMode === 'virtual'
        ? true
        : consultationMode === 'in_person'
          ? false
          : (doc.consultationModes || []).includes('virtual'),
    );
    setBookReason(
      symptomText.trim()
        ? `Consultation for ${symptomText.trim().slice(0, 80)}`
        : `${doc.specialty} Consultation`,
    );
    setBookNotes('');
  };

  const handleAutoBook = async () => {
    setAutoBooking(true);
    setError('');
    try {
      const payload: any = {
        consultationMode,
        autoConfirm: true,
      };
      if (symptomText.trim()) payload.symptomText = symptomText.trim();
      if (specialty.trim()) payload.specialty = specialty.trim();
      if (location.trim()) payload.location = location.trim();
      if (maxFee.trim() && Number.isFinite(Number(maxFee))) payload.maxFee = Number(maxFee);

      const res = await appointmentsApi.autoBook(payload);
      setConfirmedBooking({ ...res.data.appointment, autoBooked: true });
      toast.success(`Auto-booked & confirmed with ${res.data.matchedDoctor?.fullName}!`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Unable to auto-book right now.';
      setError(msg);
      toast.error(msg);
    } finally {
      setAutoBooking(false);
    }
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor || !bookDate) return;
    setBooking(true);
    try {
      const symptomList = symptomText
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await appointmentsApi.create({
        clinicianId: selectedDoctor.id,
        scheduledAt: new Date(bookDate).toISOString(),
        reason: bookReason.trim() || `${selectedDoctor.specialty} Consultation`,
        notes: bookNotes.trim() || undefined,
        isVirtual: bookVirtual,
        symptoms: symptomList,
        matchedSpecialty: selectedDoctor.matchedSpecialty || selectedDoctor.specialty,
        matchScore: selectedDoctor.matchScore,
        patientLocation: location.trim() || undefined,
      });
      setConfirmedBooking(res.data);
      setSelectedDoctor(null);
      toast.success(`Booked with ${selectedDoctor.fullName}!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not complete booking.');
    } finally {
      setBooking(false);
    }
  };

  const addSymptomChip = (chip: string) => {
    const existing = symptomText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (existing.some((s) => s.toLowerCase() === chip.toLowerCase())) return;
    setSymptomText([...existing, chip].join(', '));
  };

  const currency = matchResult?.currency || meta?.currency || 'PKR';
  const doctors = matchResult?.doctors || [];
  const triage = matchResult?.triage;
  const recommendedSpecialties = matchResult?.recommendedSpecialties || [];
  const recentSymptoms: string[] = matchResult?.patientProfileHints?.recentSymptoms || [];

  if (loading) {
    return (
      <DashboardLayout role="patient">
        <LoadingSkeleton variant="list" rows={5} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="patient">
      <div className="space-y-6">
        <DashboardPageHero
          title="Find & Connect with a Doctor"
          subtitle="AI-powered specialist matching based on your symptoms, location, specialty, and consultation rate — with transparent platform commission."
          actions={
            <button
              onClick={() => navigate('/dashboard/patient/appointments')}
              className="btn-secondary text-sm flex items-center gap-2"
            >
              <Calendar className="w-4 h-4" /> My Appointments
            </button>
          }
        />

        {/* Confirmed Booking Banner */}
        {confirmedBooking && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                <CheckCircle className="w-5 h-5" />
                {confirmedBooking.autoBooked ? 'Auto-Booked & Confirmed' : 'Appointment Requested'} — Ref #{confirmedBooking.bookingReference}
              </div>
              <p className="text-sm text-emerald-700">
                Connected with <strong>{confirmedBooking.clinician?.fullName}</strong> ({confirmedBooking.clinician?.specialty}) for{' '}
                {new Date(confirmedBooking.scheduledAt).toLocaleString()}.
              </p>
              <div className="flex flex-wrap gap-3 text-xs text-emerald-800 pt-1">
                <span>Consultation Fee: <strong>{confirmedBooking.currency} {Number(confirmedBooking.consultationFee || 0).toLocaleString()}</strong></span>
                <span>Platform Commission ({confirmedBooking.platformCommissionRate}%): <strong>{confirmedBooking.currency} {Number(confirmedBooking.platformCommissionAmount || 0).toLocaleString()}</strong></span>
                <span>Doctor Payout: <strong>{confirmedBooking.currency} {Number(confirmedBooking.clinicianPayoutAmount || 0).toLocaleString()}</strong></span>
              </div>
              {confirmedBooking.meetLink && (
                <a
                  href={confirmedBooking.meetLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline pt-1"
                >
                  <Video className="w-3.5 h-3.5" /> Virtual Consultation Room Ready <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => navigate('/dashboard/patient/appointments')}
                className="btn-primary text-xs !py-2"
              >
                View Appointments
              </button>
              <button
                onClick={() => setConfirmedBooking(null)}
                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Smart Matching Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runMatch();
          }}
          className="rounded-2xl border border-slate-200/90 bg-white shadow-surface p-5 space-y-4"
        >
          <div className="grid lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Symptoms or Health Concern
              </label>
              <div className="relative">
                <Stethoscope className="w-4 h-4 text-teal-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  className="input-field !pl-9"
                  placeholder="e.g. chest tightness, dizziness, persistent cough, migraine..."
                  value={symptomText}
                  onChange={(e) => setSymptomText(e.target.value)}
                />
              </div>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Location / City
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-teal-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  list="live-cities-list"
                  className="input-field !pl-9"
                  placeholder="Karachi, Lahore, Islamabad..."
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
                <datalist id="live-cities-list">
                  {(meta?.cities || []).map((c: string) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Specialty (Optional)
              </label>
              <SelectField
                ariaLabel="Doctor specialty"
                value={specialty}
                onChange={setSpecialty}
                className="!py-2.5 !pl-3 !pr-3 text-sm"
                options={[
                  { value: '', label: 'Auto-match via AI' },
                  ...(meta?.specialties || []).map((s: string) => ({ value: s, label: s })),
                ]}
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Max Fee ({currency})
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-teal-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min={0}
                  step={100}
                  className="input-field !pl-9"
                  placeholder={meta?.feeRange ? `Up to ${meta.feeRange.max}` : 'Any budget'}
                  value={maxFee}
                  onChange={(e) => setMaxFee(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Secondary controls + quick symptom chips from patient profile */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-3">
              <SelectField
                ariaLabel="Consultation mode"
                value={consultationMode}
                onChange={(v) => setConsultationMode(v as any)}
                containerClassName="w-40"
                className="!py-2 !pl-3 !pr-3 text-xs"
                options={[
                  { value: 'any', label: 'Any Visit Mode' },
                  { value: 'virtual', label: 'Virtual Video' },
                  { value: 'in_person', label: 'In-Person Clinic' },
                ]}
              />
              <SelectField
                ariaLabel="Sort doctors"
                value={sortBy}
                onChange={(v) => setSortBy(v as any)}
                containerClassName="w-44"
                className="!py-2 !pl-3 !pr-3 text-xs"
                options={[
                  { value: 'match', label: 'Sort: Best Match' },
                  { value: 'fee_asc', label: 'Sort: Lowest Fee' },
                  { value: 'fee_desc', label: 'Sort: Highest Fee' },
                  { value: 'distance', label: 'Sort: Nearest' },
                  { value: 'rating', label: 'Sort: Top Rated' },
                  { value: 'experience', label: 'Sort: Most Experienced' },
                ]}
              />
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={strictBudget}
                  onChange={(e) => setStrictBudget(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                Only within max fee
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAutoBook}
                disabled={autoBooking || matching}
                className="px-4 py-2.5 rounded-xl bg-[#0f766e] text-white text-sm font-semibold hover:bg-[#115e59] shadow-sm flex items-center gap-1.5 disabled:opacity-50 transition-all"
              >
                <Zap className={`w-4 h-4 ${autoBooking ? 'animate-pulse' : ''}`} />
                {autoBooking ? 'Auto-Booking...' : 'Auto-Book Best Match'}
              </button>
              <button
                type="submit"
                disabled={matching || autoBooking}
                className="btn-primary text-sm flex items-center gap-2 disabled:opacity-50"
              >
                {matching ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin" /> Matching Doctors...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" /> Match Best Doctors
                  </>
                )}
              </button>
            </div>
          </div>

          {recentSymptoms.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Your recent symptoms:</span>
              {recentSymptoms.map((sym) => (
                <button
                  type="button"
                  key={sym}
                  onClick={() => addSymptomChip(sym)}
                  className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 hover:bg-teal-100 font-medium transition-colors"
                >
                  + {sym}
                </button>
              ))}
            </div>
          )}
        </form>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3.5 rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        {/* Live AI Triage & Recommended Specialties Panel */}
        {triage && (
          <div
            className={`rounded-2xl border p-5 space-y-3 ${
              triage.urgency === 'urgent'
                ? 'bg-red-50 border-red-200 text-red-900'
                : triage.urgency === 'soon'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-teal-50/70 border-teal-200 text-teal-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Sparkles className="w-4 h-4" />
                {triage.aiPowered ? 'Gemini AI Symptom Routing' : 'Smart Care Routing'}
                <span className="px-2 py-0.5 rounded-full text-[11px] uppercase tracking-wider bg-white/80 font-bold">
                  {triage.urgency}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs opacity-80">
                {matchResult?.locationResolved?.displayName && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {matchResult.locationResolved.displayName.split(',').slice(0, 2).join(', ')}
                  </span>
                )}
                <span>Platform Commission: <strong>{matchResult?.platformCommissionRate}%</strong> (included in fee)</span>
              </div>
            </div>
            <p className="text-sm leading-relaxed">{triage.summary}</p>
            {recommendedSpecialties.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {recommendedSpecialties.map((rec: any) => (
                  <button
                    key={rec.specialty}
                    type="button"
                    onClick={() => {
                      setSpecialty(rec.specialty);
                      runMatch({ specialty: rec.specialty });
                    }}
                    className="text-left px-3 py-2 rounded-xl bg-white/90 hover:bg-white border border-black/5 shadow-sm transition-all"
                  >
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      {rec.specialty}
                      <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded-full">
                        {Math.round((rec.confidence || 0.8) * 100)}% fit
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{rec.reason}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Matched Doctors Grid */}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">
            Showing {doctors.length} matched {doctors.length === 1 ? 'clinician' : 'clinicians'}
          </h2>
          {specialty && (
            <button
              onClick={() => {
                setSpecialty('');
                runMatch({ specialty: '' });
              }}
              className="text-xs text-teal-600 hover:underline"
            >
              Clear specialty filter ({specialty})
            </button>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          {doctors.map((doc: any) => (
            <div
              key={doc.id}
              className="rounded-2xl border border-slate-200/90 bg-white shadow-surface hover:border-teal-200 hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-[#0f766e] text-white font-bold text-lg flex items-center justify-center shrink-0">
                      {doc.fullName.replace(/^Dr\.\s*/i, '')[0]}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 truncate">{doc.fullName}</h3>
                      <div className="text-sm font-medium text-teal-700">{doc.specialty}</div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Building className="w-3.5 h-3.5" /> {doc.facilityName}
                        </span>
                        {doc.city && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {doc.city}
                            {doc.distanceKm != null ? ` (${doc.distanceKm} km)` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-bold ring-1 ring-teal-200">
                      <Sparkles className="w-3 h-3" /> {doc.matchScore}% Match
                    </div>
                    <div className="flex items-center justify-end gap-1 text-xs text-amber-600 font-semibold mt-1.5">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {Number(doc.rating || 4.7).toFixed(1)}
                      <span className="text-slate-400 font-normal">({doc.reviewCount || 0})</span>
                    </div>
                  </div>
                </div>

                {/* Bio */}
                {doc.bio && <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{doc.bio}</p>}

                {/* Match Reasons */}
                {doc.matchReasons?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {doc.matchReasons.map((reason: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium"
                      >
                        ✓ {reason}
                      </span>
                    ))}
                  </div>
                )}

                {/* Meta badges */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-100">
                    <Award className="w-3 h-3 text-teal-600" /> {doc.yearsExperience} yrs exp
                  </span>
                  {(doc.consultationModes || []).includes('virtual') && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700">
                      <Video className="w-3 h-3" /> Virtual Available
                    </span>
                  )}
                  {(doc.consultationModes || []).includes('in_person') && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                      <Building className="w-3 h-3" /> In-Person
                    </span>
                  )}
                  {doc.availableDays?.length > 0 && (
                    <span className="text-slate-400">Days: {doc.availableDays.join(', ')}</span>
                  )}
                </div>
              </div>

              {/* Rate, Commission & Connect CTA */}
              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-lg font-extrabold text-slate-900">
                    {doc.billing?.currency || currency} {Number(doc.consultationFee).toLocaleString()}
                    <span className="text-xs font-normal text-slate-500"> / consultation</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Includes {doc.billing?.platformCommissionRate}% platform commission ({doc.billing?.currency || currency}{' '}
                    {Number(doc.billing?.platformCommissionAmount || 0).toLocaleString()}) · Doctor receives{' '}
                    {doc.billing?.currency || currency} {Number(doc.billing?.clinicianPayoutAmount || 0).toLocaleString()}
                  </div>
                </div>
                <button
                  onClick={() => openBookModal(doc)}
                  className="btn-primary text-xs !py-2.5 !px-4 shrink-0 flex items-center justify-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5" /> Connect & Book
                </button>
              </div>
            </div>
          ))}
        </div>

        {doctors.length === 0 && !matching && (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-100">
            <Stethoscope className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600 font-medium">No clinicians matched these exact filters.</p>
            <button
              onClick={() => {
                setSpecialty('');
                setMaxFee('');
                setStrictBudget(false);
                setConsultationMode('any');
                runMatch({ specialty: '', maxFee: '', strictBudget: false, consultationMode: 'any' });
              }}
              className="btn-secondary text-sm mt-4"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Direct Connection & Booking Modal */}
        {selectedDoctor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Connect with {selectedDoctor.fullName}</h2>
                  <p className="text-xs text-slate-500">
                    {selectedDoctor.specialty} · {selectedDoctor.facilityName}
                    {selectedDoctor.city ? `, ${selectedDoctor.city}` : ''}
                  </p>
                </div>
                <button onClick={() => setSelectedDoctor(null)} className="p-1 text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Transparent Billing & Commission Summary */}
              <div className="bg-teal-50/70 border border-teal-100 rounded-xl p-4 mb-4 space-y-1.5 text-xs">
                <div className="font-semibold text-teal-900 mb-1">Consultation Fee & Platform Commission Breakdown</div>
                <div className="flex justify-between text-slate-700">
                  <span>Consultation Fee</span>
                  <span className="font-semibold">
                    {selectedDoctor.billing?.currency} {Number(selectedDoctor.consultationFee).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>HealthSphere Platform Commission ({selectedDoctor.billing?.platformCommissionRate}%)</span>
                  <span>
                    {selectedDoctor.billing?.currency}{' '}
                    {Number(selectedDoctor.billing?.platformCommissionAmount || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Clinician Net Payout</span>
                  <span>
                    {selectedDoctor.billing?.currency}{' '}
                    {Number(selectedDoctor.billing?.clinicianPayoutAmount || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-teal-900 font-bold pt-1.5 border-t border-teal-200/70">
                  <span>Total Payable (Direct Settlement · No Online Gateway Required)</span>
                  <span>
                    {selectedDoctor.billing?.currency} {Number(selectedDoctor.consultationFee).toLocaleString()}
                  </span>
                </div>
              </div>

              <form onSubmit={handleBookSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Consultation Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!(selectedDoctor.consultationModes || []).includes('virtual')}
                      onClick={() => setBookVirtual(true)}
                      className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-40 ${
                        bookVirtual
                          ? 'border-teal-600 bg-teal-50 text-teal-800'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Video className="w-4 h-4" /> Virtual Video Room
                    </button>
                    <button
                      type="button"
                      disabled={!(selectedDoctor.consultationModes || []).includes('in_person')}
                      onClick={() => setBookVirtual(false)}
                      className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-40 ${
                        !bookVirtual
                          ? 'border-teal-600 bg-teal-50 text-teal-800'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Building className="w-4 h-4" /> In-Person Visit
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Select Date (Live Conflict-Checked Slots)</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().slice(0, 10)}
                    className="input-field"
                    value={slotDate}
                    onChange={(e) => {
                      setSlotDate(e.target.value);
                      if (selectedDoctor && e.target.value) {
                        loadDoctorSlots(selectedDoctor.id, e.target.value);
                      }
                    }}
                  />
                  <div className="mt-2">
                    <div className="text-xs text-slate-500 mb-1.5 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {loadingSlots ? 'Checking doctor schedule...' : 'Available Time Slots (UTC):'}
                    </div>
                    {!loadingSlots && availableSlots.length > 0 && (
                      <div className="grid grid-cols-4 gap-1.5 max-h-32 overflow-y-auto">
                        {availableSlots.map((slot: any) => (
                          <button
                            type="button"
                            key={slot.start}
                            disabled={!slot.available}
                            onClick={() => setBookDate(slot.start)}
                            className={`px-2 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                              bookDate === slot.start
                                ? 'bg-teal-600 text-white border-teal-600'
                                : slot.available
                                  ? 'bg-white text-slate-700 border-slate-200 hover:border-teal-400 hover:bg-teal-50'
                                  : 'bg-slate-100 text-slate-400 border-slate-100 cursor-not-allowed line-through'
                            }`}
                          >
                            {slot.label}
                          </button>
                        ))}
                      </div>
                    )}
                    {!loadingSlots && availableSlots.every((s: any) => !s.available) && (
                      <p className="text-xs text-amber-700 bg-amber-50 rounded-lg p-2">
                        No open slots on this date. Pick another working day ({(selectedDoctor.availableDays || []).join(', ')}).
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Reason for Visit</label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    value={bookReason}
                    onChange={(e) => setBookReason(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Additional Notes for Doctor</label>
                  <textarea
                    rows={2}
                    className="input-field resize-none"
                    placeholder="Duration of symptoms, current medications, or questions..."
                    value={bookNotes}
                    onChange={(e) => setBookNotes(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={booking}
                  className="btn-primary w-full disabled:opacity-50"
                >
                  {booking ? 'Connecting & Booking...' : 'Confirm & Connect with Doctor'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
