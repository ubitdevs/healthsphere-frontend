import { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardPageHero from '../../components/DashboardPageHero';
import SelectField from '../../components/form/SelectField';
import { useAuth } from '../../contexts/AuthContext';
import { cliniciansApi, patientsApi, recordsApi } from '../../api/endpoints';
import {
  Search, ChevronRight, User, FileText, Activity, Plus,
  Brain, FlaskConical, NotebookPen, ChevronDown, Loader2, AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import { useTranslation } from 'react-i18next';
import { dedupeInsights, evaluateLabAbnormal, formatEnumLabel, formatShortDate } from '../../utils/formatters';

type DetailTab = 'labs' | 'history' | 'insights' | 'notes';

export default function ClinicianPatients() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const role = (user?.role || 'clinician') as 'clinician' | 'admin';
  const clinicianId = user?.clinician?.id;
  const [patients, setPatients] = useState<any[]>([]);
  const [allConditions, setAllConditions] = useState<string[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [filter, setFilter] = useState('');

  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('labs');
  const [detailLoading, setDetailLoading] = useState(false);
  const [patientTimeline, setPatientTimeline] = useState<any[]>([]);
  const [patientLabs, setPatientLabs] = useState<any[]>([]);
  const [patientInsights, setPatientInsights] = useState<any[]>([]);
  const [patientNotes, setPatientNotes] = useState<any[]>([]);
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteStatus, setNoteStatus] = useState('');
  const [showAddRecord, setShowAddRecord] = useState(false);
  const [savingRecord, setSavingRecord] = useState(false);
  const [recordForm, setRecordForm] = useState({ recordType: 'visit', title: '', content: '' });
  const hasLoadedOnce = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const loadPatients = async () => {
      if (role !== 'admin' && !clinicianId) {
        setError('Clinician profile not found.');
        setPatients([]);
        setInitialLoading(false);
        return;
      }
      if (!hasLoadedOnce.current) setInitialLoading(true);
      else setSearching(true);
      setError('');
      try {
        let rows: any[] = [];
        if (role === 'admin') {
          const res = await patientsApi.list({ search: debouncedSearch, limit: 100 });
          rows = res.data?.data || res.data?.items || [];
          if (filter) rows = rows.filter((patient: any) => (patient.chronicConditions || []).includes(filter));
          if (sort === 'name') rows = [...rows].sort((a: any, b: any) => a.fullName.localeCompare(b.fullName));
        } else {
          const res = await cliniciansApi.getPatients(clinicianId as string, {
            search: debouncedSearch,
            sort,
            filter,
          });
          rows = res.data?.data || res.data?.items || [];
        }
        if (!active) return;
        setPatients(rows);
        if (!debouncedSearch && !filter) {
          setAllConditions([...new Set(rows.flatMap((p: any) => p.chronicConditions || []))].sort());
        }
        hasLoadedOnce.current = true;
      } catch {
        if (!active) return;
        setError('Unable to load patients. Please check your connection and try again.');
        setPatients([]);
      } finally {
        if (active) {
          setInitialLoading(false);
          setSearching(false);
        }
      }
    };
    loadPatients();
    return () => { active = false; };
  }, [role, clinicianId, debouncedSearch, sort, filter]);

  const conditionOptions = allConditions.length > 0
    ? allConditions
    : [...new Set(patients.flatMap((p: any) => p.chronicConditions || []))].sort();

  const viewPatient = async (patient: any) => {
    setSelectedPatient(patient);
    setDetailTab('labs');
    setExpandedEventId(null);
    setNoteStatus('');
    setDetailLoading(true);
    try {
      const [tl, labs, ins, notes] = await Promise.all([
        patientsApi.timeline(patient.id),
        patientsApi.labResults(patient.id, { limit: 50 }),
        patientsApi.insights(patient.id),
        cliniciansApi.getNotes(patient.id),
      ]);
      setPatientTimeline(tl.data?.data || tl.data?.items || []);
      setPatientLabs(labs.data?.data || labs.data?.items || []);
      setPatientInsights(dedupeInsights(ins.data?.data || ins.data?.items || []));
      setPatientNotes(notes.data?.data || notes.data?.items || []);
    } catch {
      setPatientTimeline([]);
      setPatientLabs([]);
      setPatientInsights([]);
      setPatientNotes([]);
    } finally {
      setDetailLoading(false);
    }
  };

  const addRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient || !recordForm.title.trim() || !recordForm.content.trim()) return;
    setSavingRecord(true);
    try {
      await recordsApi.create(selectedPatient.id, {
        recordType: recordForm.recordType,
        title: recordForm.title.trim(),
        content: recordForm.content.trim(),
      });
      const tl = await patientsApi.timeline(selectedPatient.id);
      setPatientTimeline(tl.data?.data || tl.data?.items || []);
      setRecordForm({ recordType: 'visit', title: '', content: '' });
      setShowAddRecord(false);
      toast.success('Medical record added to patient timeline!');
    } catch {
      toast.error('Failed to add medical record.');
    } finally {
      setSavingRecord(false);
    }
  };

  const addNote = async () => {
    if (!noteText.trim() || !selectedPatient) return;
    setSavingNote(true);
    setNoteStatus('');
    try {
      await cliniciansApi.addNote(selectedPatient.id, noteText.trim());
      const notesRes = await cliniciansApi.getNotes(selectedPatient.id);
      setPatientNotes(notesRes.data?.data || notesRes.data?.items || []);
      setNoteText('');
      setNoteStatus('Note saved.');
      toast.success('Clinical note saved.');
    } catch {
      setNoteStatus('Failed to save note.');
      toast.error('Failed to save note.');
    } finally {
      setSavingNote(false);
    }
  };

  if (initialLoading) {
    return (
      <DashboardLayout role={role}>
        <LoadingSkeleton variant="table" rows={5} />
      </DashboardLayout>
    );
  }

  if (selectedPatient) {
    const tabs: { key: DetailTab; label: string; count: number; icon: any }[] = [
      { key: 'labs', label: 'Lab Results', count: patientLabs.length, icon: FlaskConical },
      { key: 'history', label: t('pages.clinicianPatients.recentHistory'), count: patientTimeline.length, icon: FileText },
      { key: 'insights', label: t('pages.patientOverview.aiInsights'), count: patientInsights.length, icon: Brain },
      { key: 'notes', label: role === 'admin' ? 'Clinical Notes' : t('pages.clinicianPatients.yourNotes'), count: patientNotes.length, icon: NotebookPen },
    ];

    return (
      <DashboardLayout role={role}>
        <div className="space-y-6">
          <DashboardPageHero
            title={selectedPatient.fullName}
            subtitle={
              selectedPatient.email || selectedPatient.user?.email
                ? `${selectedPatient.email || selectedPatient.user?.email} · ${t('pages.clinicianPatients.patientSummary')}`
                : t('pages.clinicianPatients.patientSummary')
            }
            actions={
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                className="btn-ghost text-sm flex items-center gap-1"
              >
                ← {t('pages.clinicianPatients.back')}
              </button>
            }
          />

          {/* Patient Conditions & Medications Summary */}
          <div className="card !p-4 flex flex-wrap items-center gap-2">
            {(selectedPatient.chronicConditions || []).map((condition: string) => (
              <span key={condition} className="rounded-full bg-orange-50 px-3 py-1 text-xs font-medium text-orange-700 ring-1 ring-orange-100">
                {condition}
              </span>
            ))}
            {(selectedPatient.medications || []).map((med: string) => (
              <span key={med} className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 ring-1 ring-teal-100">
                {med}
              </span>
            ))}
            {!selectedPatient.chronicConditions?.length && !selectedPatient.medications?.length && (
              <span className="text-xs text-slate-500">{t('pages.clinicianPatients.noConditions')}</span>
            )}
          </div>

          {/* Section Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3" role="tablist" aria-label="Patient record sections">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = detailTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDetailTab(tab.key)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {detailLoading ? (
            <LoadingSkeleton variant="list" rows={4} />
          ) : (
            <>
              {/* Labs Tab */}
              {detailTab === 'labs' && (
                <div className="rounded-2xl border border-slate-200/90 bg-white shadow-surface overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                      <FlaskConical className="w-5 h-5 text-teal-600" /> Lab Results
                    </h2>
                    <span className="text-xs text-slate-500">{patientLabs.length} results</span>
                  </div>
                  {patientLabs.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50/90 border-b border-slate-200/80 text-left">
                          <tr>
                            <th className="px-4 py-3.5 text-slate-500">Test</th>
                            <th className="px-4 py-3.5 text-slate-500">Value</th>
                            <th className="px-4 py-3.5 text-slate-500">Reference</th>
                            <th className="px-4 py-3.5 text-slate-500">Date</th>
                            <th className="px-4 py-3.5 text-slate-500">Facility</th>
                            <th className="px-4 py-3.5 text-slate-500">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {patientLabs.map((lab: any) => {
                            const abnormal = evaluateLabAbnormal(lab.value, lab.referenceRange, lab.isAbnormal);
                            return (
                              <tr key={lab.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 font-medium text-slate-900">{lab.testName}</td>
                                <td className="px-4 py-3 font-mono text-sm">
                                  {lab.value} <span className="text-slate-400">{lab.unit}</span>
                                </td>
                                <td className="px-4 py-3 text-slate-500">{lab.referenceRange || '—'}</td>
                                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatShortDate(lab.testDate)}</td>
                                <td className="px-4 py-3 text-slate-500">{lab.facility?.name || '—'}</td>
                                <td className="px-4 py-3">
                                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${abnormal ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
                                    {abnormal ? 'Abnormal' : 'Normal'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 text-center py-10">No lab results recorded for this patient.</p>
                  )}
                </div>
              )}

              {/* Medical History Tab */}
              {detailTab === 'history' && (
                <div className="rounded-2xl border border-slate-200/90 bg-white shadow-surface p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-lg font-semibold text-slate-900">{t('pages.clinicianPatients.recentHistory')}</h2>
                    <button
                      type="button"
                      onClick={() => setShowAddRecord((v) => !v)}
                      className="btn-secondary text-xs !py-1.5 !px-3 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Medical Record
                    </button>
                  </div>
                  {showAddRecord && (
                    <form onSubmit={addRecord} className="mb-4 p-4 rounded-xl bg-teal-50/50 border border-teal-100 space-y-3">
                      <div className="grid sm:grid-cols-2 gap-3">
                        <input
                          required
                          className="input-field"
                          placeholder="Record Title (e.g. Follow-Up Visit)"
                          value={recordForm.title}
                          onChange={(e) => setRecordForm({ ...recordForm, title: e.target.value })}
                        />
                        <select
                          aria-label="Record type"
                          className="input-field"
                          value={recordForm.recordType}
                          onChange={(e) => setRecordForm({ ...recordForm, recordType: e.target.value })}
                        >
                          <option value="visit">Visit</option>
                          <option value="prescription">Prescription</option>
                          <option value="lab_report">Lab Report</option>
                          <option value="imaging">Imaging</option>
                          <option value="note">Clinical Note</option>
                          <option value="referral">Referral</option>
                          <option value="discharge_summary">Discharge Summary</option>
                        </select>
                      </div>
                      <textarea
                        required
                        rows={2}
                        className="input-field resize-none"
                        placeholder="Clinical findings, assessment, and plan..."
                        value={recordForm.content}
                        onChange={(e) => setRecordForm({ ...recordForm, content: e.target.value })}
                      />
                      <div className="flex gap-2">
                        <button type="submit" disabled={savingRecord} className="btn-primary text-xs !py-2">
                          {savingRecord ? 'Saving...' : 'Save Medical Record'}
                        </button>
                        <button type="button" onClick={() => setShowAddRecord(false)} className="btn-ghost text-xs">Cancel</button>
                      </div>
                    </form>
                  )}
                  <div className="space-y-3">
                    {patientTimeline.map((event: any) => {
                      const expanded = expandedEventId === event.id;
                      const metaParts = [formatShortDate(event.date), event.facility?.name].filter(Boolean);
                      return (
                        <button
                          key={event.id}
                          type="button"
                          onClick={() => setExpandedEventId(expanded ? null : event.id)}
                          className="w-full text-left flex items-start gap-3 p-3.5 bg-slate-50 hover:bg-teal-50/40 rounded-xl transition-colors"
                        >
                          <FileText className="w-5 h-5 text-teal-600 mt-0.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <span className="text-sm font-medium text-slate-900">{event.title}</span>
                                {event.type && (
                                  <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-medium text-slate-600">
                                    {formatEnumLabel(event.type)}
                                  </span>
                                )}
                              </div>
                              <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">{metaParts.join(' · ')}</div>
                            {expanded && event.content && (
                              <p className="mt-2 pt-2 border-t border-slate-200/70 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                                {event.content}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                    {patientTimeline.length === 0 && (
                      <p className="text-sm text-slate-500 text-center py-8">No medical history records found.</p>
                    )}
                  </div>
                </div>
              )}

              {/* AI Insights Tab */}
              {detailTab === 'insights' && (
                <div className="rounded-2xl border border-slate-200/90 bg-white shadow-surface p-6">
                  <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <Brain className="w-5 h-5 text-purple-600" /> {t('pages.patientOverview.aiInsights')}
                  </h2>
                  {patientInsights.length > 0 ? (
                    <div className="space-y-2.5">
                      {patientInsights.slice(0, 10).map((ins: any, i: number) => (
                        <div key={ins.id || i} className="bg-purple-50/70 border border-purple-100 rounded-xl p-3.5 text-sm text-purple-950">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            {ins.metric && (
                              <span className="px-2 py-0.5 rounded-full bg-white text-purple-700 text-xs font-medium">
                                {ins.metric}
                              </span>
                            )}
                            {ins.severity && (
                              <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[11px] font-medium">
                                {formatEnumLabel(ins.severity)}
                              </span>
                            )}
                            {ins.generatedAt && (
                              <span className="text-[11px] text-purple-600/80 ml-auto">{formatShortDate(ins.generatedAt)}</span>
                            )}
                          </div>
                          <p className="text-sm text-slate-800 leading-relaxed">{ins.insightText}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 text-center py-8">No AI insights generated for this patient yet.</p>
                  )}
                </div>
              )}

              {/* Clinical Notes Tab */}
              {detailTab === 'notes' && (
                <div className="rounded-2xl border border-slate-200/90 bg-white shadow-surface p-6">
                  <h2 className="text-lg font-semibold text-slate-900 mb-4">
                    {role === 'admin' ? 'Clinical Notes' : t('pages.clinicianPatients.yourNotes')}
                  </h2>
                  {patientNotes.length > 0 ? (
                    <div className="space-y-2 mb-4">
                      {patientNotes.map((note: any) => (
                        <div key={note.id} className="bg-slate-50 rounded-xl p-3.5 text-sm text-slate-700">
                          {note.noteText}
                          <div className="text-xs text-slate-500 mt-1">
                            {note.clinician?.fullName && `${note.clinician.fullName} · `}
                            {new Date(note.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 mb-4">No clinical notes added yet.</p>
                  )}
                  {role === 'clinician' && (
                    <>
                      {noteStatus && (
                        <div className={`text-xs mb-2 ${noteStatus === 'Note saved.' ? 'text-green-600' : 'text-red-600'}`}>
                          {noteStatus}
                        </div>
                      )}
                      <textarea
                        className="input-field resize-none mb-3"
                        rows={3}
                        placeholder={t('pages.clinicianPatients.notesPlaceholder')}
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={addNote}
                        disabled={savingNote || !noteText.trim()}
                        className="btn-primary text-sm disabled:opacity-50"
                      >
                        {savingNote ? t('common.saving') : t('pages.clinicianPatients.saveNote')}
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role={role}>
      <div className="space-y-6">
        <DashboardPageHero
          title={role === 'admin' ? 'Platform Patients' : t('pages.clinicianPatients.title')}
          subtitle={
            role === 'admin'
              ? 'Search, filter, and inspect registered patient records across HealthSphere.'
              : t('pages.clinicianPatients.description')
          }
        />

        {error && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Controls — stacked below md so search input never squishes */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              aria-label={t('pages.clinicianPatients.search')}
              className="input-field !ps-10 !pe-9 w-full"
              placeholder={t('pages.clinicianPatients.search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {searching && (
              <Loader2 className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-teal-600 animate-spin" />
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <SelectField
              ariaLabel={t('pages.clinicianPatients.sortBy')}
              value={sort}
              onChange={setSort}
              containerClassName="w-full sm:w-[175px]"
              className="!py-2.5 !pl-3 !pr-3 text-sm"
              options={[
                { value: 'recent', label: t('pages.clinicianPatients.mostRecent') },
                { value: 'name', label: t('pages.clinicianPatients.nameAZ') },
              ]}
            />
            <SelectField
              ariaLabel={t('pages.clinicianPatients.filterByCondition')}
              value={filter}
              onChange={setFilter}
              containerClassName="w-full sm:w-[220px]"
              className="!py-2.5 !pl-3 !pr-3 text-sm"
              options={[
                { value: '', label: t('pages.patientOverview.conditions') },
                ...conditionOptions.map((condition) => ({ value: condition, label: condition })),
              ]}
            />
          </div>
        </div>

        {/* Patient list */}
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {patients.map((p) => (
            <button
              type="button"
              key={p.id}
              onClick={() => viewPatient(p)}
              className="group relative w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-teal-500"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0f766e] text-lg font-bold text-white shadow-sm shadow-teal-900/20">
                  {p.fullName?.[0]?.toUpperCase() || 'P'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-900 group-hover:text-teal-800">{p.fullName}</div>
                      <div className="mt-1 truncate text-xs text-slate-500">
                        {p.email || p.user?.email || p.phone || t('pages.clinicianPatients.patientRecord')}
                      </div>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition-colors group-hover:bg-teal-50 group-hover:text-teal-700">
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-3 flex min-h-6 flex-wrap gap-1.5">
                    {p.chronicConditions?.slice(0, 2).map((condition: string) => (
                      <span key={condition} className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-medium text-orange-700 ring-1 ring-orange-100">{condition}</span>
                    ))}
                    {(p.chronicConditions?.length || 0) > 2 && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">+{p.chronicConditions.length - 2}</span>
                    )}
                    {!p.chronicConditions?.length && (
                      <span className="text-xs text-slate-400">{t('pages.clinicianPatients.noConditions')}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                <span className="flex items-center gap-2 text-xs text-slate-500">
                  <FileText className="h-4 w-4 text-teal-600" />
                  <span><strong className="font-semibold text-slate-800">{p._count?.medicalRecords ?? '—'}</strong> {p._count?.medicalRecords === 1 ? 'record' : 'records'}</span>
                </span>
                <span className="flex items-center gap-2 text-xs text-slate-500">
                  <Activity className="h-4 w-4 text-cyan-700" />
                  <span><strong className="font-semibold text-slate-800">{p._count?.appointments ?? '—'}</strong> {p._count?.appointments === 1 ? 'appointment' : 'appointments'}</span>
                </span>
              </div>
            </button>
          ))}
        </div>

        {!error && !searching && patients.length === 0 && (
          <div className="text-center py-16">
            <User className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">{t('pages.clinicianPatients.empty')}</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
