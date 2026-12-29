import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import { useAuth } from '../../contexts/AuthContext';
import { cliniciansApi, facilitiesApi, patientsApi } from '../../api/endpoints';
import {
  Settings, Shield, Save, Edit3, User, AlertTriangle,
  Mail, Phone, MapPin, BadgeCheck, ShieldCheck, DollarSign,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import LoadingSkeleton from '../../components/LoadingSkeleton';

function extractItems(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

export default function PatientSettings() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const role = (user?.role || 'patient') as 'patient' | 'clinician' | 'admin';
  const patientId = user?.patient?.id;
  const clinicianId = user?.clinician?.id;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [patient, setPatient] = useState<any>(null);
  const [clinician, setClinician] = useState<any>(null);
  const [consents, setConsents] = useState<any[]>([]);
  const [form, setForm] = useState({
    fullName: user?.patient?.fullName || user?.clinician?.fullName || '',
    phone: '',
    address: '',
    city: '',
  });
  const [clinicianForm, setClinicianForm] = useState({
    fullName: '',
    specialty: '',
    facilityName: '',
    city: '',
    address: '',
    consultationFee: '2500',
    yearsExperience: '5',
    treatedSymptoms: '',
    bio: '',
    isAcceptingPatients: true,
    virtualEnabled: true,
    inPersonEnabled: true,
  });

  useEffect(() => {
    const load = async () => {
      if (role === 'clinician' && clinicianId) {
        setLoading(true);
        setError('');
        try {
          const res = await cliniciansApi.get(clinicianId);
          const c = res.data;
          setClinician(c);
          setClinicianForm({
            fullName: c.fullName || '',
            specialty: c.specialty || '',
            facilityName: c.facilityName || '',
            city: c.city || '',
            address: c.address || '',
            consultationFee: String(c.consultationFee ?? 2500),
            yearsExperience: String(c.yearsExperience ?? 5),
            treatedSymptoms: (c.treatedSymptoms || []).join(', '),
            bio: c.bio || '',
            isAcceptingPatients: c.isAcceptingPatients !== false,
            virtualEnabled: (c.consultationModes || []).includes('virtual'),
            inPersonEnabled: (c.consultationModes || []).includes('in_person'),
          });
        } catch (err) {
          setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
        } finally {
          setLoading(false);
        }
        return;
      }
      if (!patientId) {
        setError('');
        setPatient(null);
        setConsents([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const [patientRes, consentsRes, facilitiesRes] = await Promise.all([
          patientsApi.get(patientId),
          patientsApi.consents(patientId),
          facilitiesApi.list(),
        ]);
        const loadedPatient = patientRes.data;
        setPatient(loadedPatient);
        setForm({
          fullName: loadedPatient?.fullName || '',
          phone: loadedPatient?.phone || '',
          address: loadedPatient?.address || '',
          city: loadedPatient?.city || '',
        });

        const consentRows = extractItems(consentsRes.data);
        const facilityRows = extractItems(facilitiesRes.data);
        const consentByFacility = new Map(consentRows.map((row) => [row.facilityId, row]));
        const rows = facilityRows.map((facility) => {
          const consent = consentByFacility.get(facility.id);
          return {
            id: facility.id,
            facilityId: facility.id,
            name: facility.name || consent?.facility?.name || '',
            type: facility.type || consent?.facility?.type || '',
            granted: consent ? consent.granted : false,
          };
        });
        consentRows.forEach((consent) => {
          if (!facilityRows.some((facility) => facility.id === consent.facilityId)) {
            rows.push({
              id: consent.id || consent.facilityId,
              facilityId: consent.facilityId,
              name: consent.facility?.name || '',
              type: consent.facility?.type || '',
              granted: consent.granted,
            });
          }
        });
        setConsents(rows);
      } catch (err) {
        setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [patientId, reloadKey, t]);

  const handleSave = async () => {
    if (role === 'clinician') {
      setSaving(true);
      setError('');
      try {
        const modes: string[] = [];
        if (clinicianForm.inPersonEnabled) modes.push('in_person');
        if (clinicianForm.virtualEnabled) modes.push('virtual');
        const res = await cliniciansApi.updateMe({
          fullName: clinicianForm.fullName.trim(),
          specialty: clinicianForm.specialty.trim(),
          facilityName: clinicianForm.facilityName.trim(),
          city: clinicianForm.city.trim() || undefined,
          address: clinicianForm.address.trim() || undefined,
          consultationFee: Number(clinicianForm.consultationFee) || 0,
          yearsExperience: Number(clinicianForm.yearsExperience) || 0,
          treatedSymptoms: clinicianForm.treatedSymptoms.split(',').map((s) => s.trim()).filter(Boolean),
          bio: clinicianForm.bio.trim() || undefined,
          isAcceptingPatients: clinicianForm.isAcceptingPatients,
          consultationModes: modes.length ? modes : ['in_person'],
        });
        setClinician(res.data);
        setSaved(true);
        setEditing(false);
        setTimeout(() => setSaved(false), 3000);
      } catch (err) {
        setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
      } finally {
        setSaving(false);
      }
      return;
    }
    if (!patientId) return;
    setSaving(true);
    setError('');
    try {
      const res = await patientsApi.update(patientId, {
        fullName: form.fullName,
        phone: form.phone,
        address: form.address,
        city: form.city || undefined,
        allergies: patient?.allergies || [],
        chronicConditions: patient?.chronicConditions || [],
        bloodType: patient?.bloodType || undefined,
        emergencyContact: patient?.emergencyContact || undefined,
      });
      setPatient(res.data);
      setSaved(true);
      setEditing(false);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
    } finally {
      setSaving(false);
    }
  };

  const toggleConsent = async (facilityId: string, granted: boolean) => {
    if (!patientId) return;
    setError('');
    try {
      await patientsApi.updateConsent(patientId, facilityId, !granted);
      setConsents((prev) =>
        prev.map((consent) =>
          consent.facilityId === facilityId ? { ...consent, granted: !granted } : consent,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.sectionTitle'));
    }
  };

  const displayName =
    form.fullName ||
    user?.clinician?.fullName ||
    (role === 'admin' ? t('roles.admin') : user?.email?.split('@')[0]) ||
    t('roles.patient');

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'HS';

  const settingsSubtitle =
    role === 'clinician'
      ? 'Manage your clinician profile, consultation fees, and practice settings.'
      : role === 'admin'
        ? 'Review your administrator account and platform access details.'
        : t('pages.settings.description');

  const profileFields: { label: string; value: string; icon: any }[] = [
    { label: t('pages.settings.fullName'), value: displayName, icon: User },
    { label: t('pages.settings.email'), value: user?.email || '', icon: Mail },
    ...(role === 'clinician'
      ? [
          { label: t('pages.settings.specialty'), value: clinician?.specialty || user?.clinician?.specialty || '', icon: BadgeCheck },
          { label: t('pages.settings.facility'), value: clinician?.facilityName || user?.clinician?.facilityName || '', icon: MapPin },
          { label: 'City / Location', value: clinician?.city || '', icon: MapPin },
          { label: 'Consultation Fee', value: clinician?.consultationFee != null ? `${clinician.currency || 'PKR'} ${Number(clinician.consultationFee).toLocaleString()}` : '', icon: DollarSign },
          { label: t('pages.settings.license'), value: clinician?.licenseNo || user?.clinician?.licenseNo || '', icon: ShieldCheck },
        ]
      : role === 'admin'
        ? [
            { label: t('pages.settings.access'), value: t('pages.settings.fullAccess'), icon: ShieldCheck },
            { label: t('pages.settings.status'), value: t('pages.settings.active'), icon: BadgeCheck },
            { label: 'Portal Scope', value: 'HealthSphere Platform Administration', icon: Settings },
          ]
        : [
            { label: t('pages.settings.phone'), value: form.phone, icon: Phone },
            { label: 'City', value: form.city, icon: MapPin },
            { label: t('pages.settings.address'), value: form.address, icon: MapPin },
          ]),
    { label: t('pages.settings.role'), value: t(`roles.${role}`), icon: Shield },
  ];

  if (loading) {
    return (
      <DashboardLayout role={role}>
        <LoadingSkeleton variant="form" rows={5} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role={role}>
      <div className="space-y-6">
        <DashboardPageHero title={t('pages.settings.title')} subtitle={settingsSubtitle} />

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl flex items-center justify-between gap-3">
            <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {error}</span>
            <button onClick={() => setReloadKey((key) => key + 1)} className="text-xs underline">{t('common.tryAgain')}</button>
          </div>
        )}

        {saved && (
          <div className="bg-green-50 border border-green-200 text-green-700 text-sm p-3 rounded-xl flex items-center gap-2">
            <Save className="w-4 h-4" /> {t('pages.settings.saved')}
          </div>
        )}

        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <User className="w-4 h-4 text-teal-600" /> {t('pages.settings.profile')}
          </div>
          <div className="card relative overflow-hidden !p-0">
            <div className="relative h-28 overflow-hidden bg-[#0f766e]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:20px_20px]"
              />
              {(patientId || role === 'clinician') && !editing && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="absolute end-5 top-5 z-10 inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-3.5 py-1.5 text-xs font-semibold text-white ring-1 ring-white/35 backdrop-blur-sm transition-colors hover:bg-white/30"
                >
                  <Edit3 className="w-3.5 h-3.5" /> {t('common.edit')}
                </button>
              )}
            </div>

            <div className="relative px-5 pb-5">
              <div className="flex flex-wrap items-start gap-4 -mt-10">
                <div className="relative shrink-0">
                  <div className="h-20 w-20 rounded-2xl bg-white p-1 shadow-lg shadow-teal-900/10 ring-1 ring-teal-100">
                    <div className="flex h-full w-full items-center justify-center rounded-xl bg-[#0f766e] text-2xl font-bold tracking-wide text-white">
                      {initials}
                    </div>
                  </div>
                  <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-white bg-emerald-400" title={t('pages.settings.active')} />
                </div>
                <div className="min-w-0 flex-1 pt-3">
                  <h2 className="truncate text-xl font-bold leading-tight text-white drop-shadow-sm">{displayName}</h2>
                  <div className="mt-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-teal-700 ring-1 ring-teal-100">
                      <ShieldCheck className="w-3 h-3" /> {t(`roles.${role}`)}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-sm text-slate-500">{user?.email || ''}</p>
                </div>
              </div>

              {editing ? (
                role === 'clinician' ? (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Full Name</label>
                      <input className="input-field" value={clinicianForm.fullName} onChange={(e) => setClinicianForm({ ...clinicianForm, fullName: e.target.value })} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Specialty</label>
                      <input className="input-field" value={clinicianForm.specialty} onChange={(e) => setClinicianForm({ ...clinicianForm, specialty: e.target.value })} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Facility Name</label>
                      <input className="input-field" value={clinicianForm.facilityName} onChange={(e) => setClinicianForm({ ...clinicianForm, facilityName: e.target.value })} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
                      <input className="input-field" value={clinicianForm.city} onChange={(e) => setClinicianForm({ ...clinicianForm, city: e.target.value })} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Consultation Fee ({clinician?.currency || 'PKR'})</label>
                      <input type="number" min={0} className="input-field" value={clinicianForm.consultationFee} onChange={(e) => setClinicianForm({ ...clinicianForm, consultationFee: e.target.value })} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Years Experience</label>
                      <input type="number" min={0} className="input-field" value={clinicianForm.yearsExperience} onChange={(e) => setClinicianForm({ ...clinicianForm, yearsExperience: e.target.value })} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-slate-700">Clinic Address</label>
                      <input className="input-field" value={clinicianForm.address} onChange={(e) => setClinicianForm({ ...clinicianForm, address: e.target.value })} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-slate-700">Treated Symptoms (comma separated)</label>
                      <input className="input-field" value={clinicianForm.treatedSymptoms} onChange={(e) => setClinicianForm({ ...clinicianForm, treatedSymptoms: e.target.value })} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-slate-700">Bio</label>
                      <textarea rows={2} className="input-field resize-none" value={clinicianForm.bio} onChange={(e) => setClinicianForm({ ...clinicianForm, bio: e.target.value })} />
                    </div>
                    <div className="sm:col-span-2 flex flex-wrap gap-4 text-xs text-slate-700">
                      <label className="inline-flex items-center gap-2"><input type="checkbox" checked={clinicianForm.isAcceptingPatients} onChange={(e) => setClinicianForm({ ...clinicianForm, isAcceptingPatients: e.target.checked })} /> Accepting New Patients</label>
                      <label className="inline-flex items-center gap-2"><input type="checkbox" checked={clinicianForm.virtualEnabled} onChange={(e) => setClinicianForm({ ...clinicianForm, virtualEnabled: e.target.checked })} /> Virtual Consultations</label>
                      <label className="inline-flex items-center gap-2"><input type="checkbox" checked={clinicianForm.inPersonEnabled} onChange={(e) => setClinicianForm({ ...clinicianForm, inPersonEnabled: e.target.checked })} /> In-Person Visits</label>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1 sm:col-span-2">
                      <button onClick={handleSave} disabled={saving} className="btn-primary text-sm flex items-center gap-1">
                        <Save className="w-4 h-4" /> {saving ? t('common.saving') : t('common.save')}
                      </button>
                      <button onClick={() => setEditing(false)} className="btn-ghost text-sm">{t('common.cancel')}</button>
                    </div>
                  </div>
                ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-700">{t('pages.settings.fullName')}</label>
                    <input className="input-field" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-700">{t('pages.settings.email')}</label>
                    <input className="input-field" value={user?.email || ''} disabled />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">{t('pages.settings.phone')}</label>
                    <input className="input-field" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
                    <input className="input-field" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-700">{t('pages.settings.address')}</label>
                    <input className="input-field" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1 sm:col-span-2">
                    <button onClick={handleSave} disabled={saving} className="btn-primary text-sm flex items-center gap-1">
                      <Save className="w-4 h-4" /> {saving ? t('common.saving') : t('common.save')}
                    </button>
                    <button onClick={() => setEditing(false)} className="btn-ghost text-sm">{t('common.cancel')}</button>
                  </div>
                </div>
                )
              ) : (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {profileFields.map((field) => {
                    const Icon = field.icon;
                    return (
                      <div key={field.label} className="group flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 transition-colors hover:border-teal-200 hover:bg-teal-50/40">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600 group-hover:bg-teal-100">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{field.label}</div>
                          <div className="mt-0.5 truncate text-sm font-medium text-slate-900">{field.value || '—'}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {patientId && (
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><Shield className="w-5 h-5 text-teal-600" /> {t('pages.settings.permissions')}</h2>
          <p className="text-xs text-slate-500 mb-4">{t('pages.settings.permissionsDescription')}</p>
          <div className="space-y-2">
            {consents.map((consent) => (
              <div key={consent.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <div>
                  <div className="text-sm font-medium text-slate-900">{consent.name}</div>
                  <div className="text-xs text-slate-500">{t(`coverage.facilityTypes.${consent.type}`, { defaultValue: consent.type })}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${consent.granted ? 'bg-teal-50 text-teal-700' : 'bg-slate-200 text-slate-600'}`}>
                    {consent.granted ? 'Granted' : 'Revoked'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={consent.granted}
                    aria-label={t(consent.granted ? 'coverage.access.granted' : 'coverage.access.revoked', { facility: consent.name })}
                    onClick={() => toggleConsent(consent.facilityId, consent.granted)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${consent.granted ? 'bg-teal-600' : 'bg-slate-300'}`}
                  >
                    <span className={`inline-block h-4 w-4 bg-white rounded-full transition-transform ${consent.granted ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>
              </div>
            ))}
            {consents.length === 0 && <p className="text-xs text-slate-500 py-4 text-center">{t('coverage.labs.empty')}</p>}
          </div>
        </div>
        )}
      </div>
    </DashboardLayout>
  );
}
