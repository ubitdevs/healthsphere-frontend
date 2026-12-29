import { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import FormattedAiText from '../../components/FormattedAiText';
import { useAuth } from '../../contexts/AuthContext';
import { Send, Brain, Sparkles, User, Bot, RefreshCw, HeartPulse, Pill, Stethoscope, FileText, Loader2, AlertTriangle, Plus, Search, MessageSquare, PanelLeft } from 'lucide-react';
import { aiApi } from '../../api/endpoints';
import { useTranslation } from 'react-i18next';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface Session {
  id: string;
  title: string;
  updatedAt?: string;
}

const patientPrompts = [
  { icon: HeartPulse, textKey: 'coverage.chat.prompts.0' },
  { icon: Pill, textKey: 'coverage.chat.prompts.1' },
  { icon: Stethoscope, textKey: 'coverage.chat.prompts.2' },
  { icon: FileText, textKey: 'coverage.chat.prompts.3' },
  { icon: Brain, textKey: 'coverage.chat.prompts.4' },
  { icon: Sparkles, textKey: 'coverage.chat.prompts.5' },
];

const clinicianPrompts = [
  { icon: FileText, label: 'Summarize Ahmed Khan recent labs and trends' },
  { icon: HeartPulse, label: 'Which patients in my roster have hypertension?' },
  { icon: Pill, label: 'Review active medications for Ahmed Khan' },
  { icon: Stethoscope, label: 'Prepare follow-up discussion points for diabetic patients' },
];

const adminPrompts = [
  { icon: Brain, label: 'Summarize patient health trends across the platform' },
  { icon: FileText, label: 'Summarize Ahmed Khan recent labs and records' },
  { icon: Sparkles, label: 'What clinical workflows benefit most from OCR digitization?' },
];

export default function AIChatPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [error, setError] = useState(false);
  const [unavailableMessage, setUnavailableMessage] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const [sessionSearch, setSessionSearch] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);

  const role: 'patient' | 'clinician' | 'admin' = user?.role || 'patient';
  const displayName = user?.patient?.fullName || user?.clinician?.fullName || user?.email?.split('@')[0] || t('coverage.chat.defaultName');

  const heroTitle = role === 'patient' ? t('pages.chat.title') : t('dashboardNav.aiAssistant');
  const heroSubtitle =
    role === 'clinician'
      ? 'Clinical AI assistant grounded in your patient records â€” ask about labs, histories, or follow-ups.'
      : role === 'admin'
        ? 'Platform AI assistant â€” query patient record summaries and clinical workflow insights.'
        : t('pages.chat.description');
  const inputPlaceholder =
    role === 'clinician'
      ? 'Ask about a patientâ€™s labs, medications, or medical history...'
      : role === 'admin'
        ? 'Ask about platform records, patient summaries, or workflows...'
        : t('coverage.chat.placeholder');

  const welcomeMessage = (): Message => ({
    id: 'welcome',
    role: 'assistant',
    content:
      role === 'clinician'
        ? `Hello ${displayName}. I am your HealthSphere Clinical AI Assistant. I can help you:\n\nâ€¢ Summarize patient lab trends and flag out-of-range biomarkers\nâ€¢ Review longitudinal medical histories and chronic conditions\nâ€¢ Organize medication lists and follow-up visit discussion points\n\nWhich patient or clinical question would you like to review?`
        : role === 'admin'
          ? `Hello ${displayName}. I am the HealthSphere AI Assistant. Ask me to summarize patient records, biomarker trends, or clinical platform workflows.`
          : t('coverage.chat.welcome', { name: displayName }),
    timestamp: new Date(),
  });

  const fetchSessions = async (): Promise<Session[]> => {
    const res = await aiApi.sessions();
    return res.data?.data || res.data?.items || [];
  };

  const fetchMessages = async (id: string): Promise<Message[]> => {
    const res = await aiApi.messages(id);
    const items = res.data?.data || res.data?.items || [];
    return items.map((m: any) => ({
      id: m.id,
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content,
      timestamp: new Date(m.createdAt),
    }));
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoadingSessions(true);
      setError(false);
      try {
        const items = await fetchSessions();
        if (!active) return;
        setSessions(items);
        if (items.length > 0) {
          setSessionId(items[0].id);
          setMessages(await fetchMessages(items[0].id));
        } else {
          setMessages([welcomeMessage()]);
        }
      } catch (err) {
        console.error('Failed to load chat sessions:', err);
        if (active) {
          setError(true);
          setMessages([welcomeMessage()]);
        }
      } finally {
        if (active) setLoadingSessions(false);
      }
    };
    init();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setMessages((prev) => prev.length === 1 && prev[0].id === 'welcome' ? [welcomeMessage()] : prev);
  }, [i18n.language, displayName]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const selectSession = async (id: string) => {
    setUnavailableMessage('');
    if (!id) {
      setSessionId(null);
      setMessages([welcomeMessage()]);
      setError(false);
      return;
    }
    setSessionId(id);
    setLoadingSessions(true);
    setError(false);
    try {
      setMessages(await fetchMessages(id));
    } catch (err) {
      console.error('Failed to load chat messages:', err);
      setError(true);
    } finally {
      setLoadingSessions(false);
    }
  };

  const sendMessage = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || loading || loadingSessions) return;

    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content: msg, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError(false);
    setUnavailableMessage('');
    try {
      const res = await aiApi.chat({ message: msg, sessionId: sessionId || undefined });
      const data = res.data || {};
      if (data.sessionId) {
        const wasNewSession = !sessionId;
        setSessionId(data.sessionId);
        if (wasNewSession) {
          try {
            setSessions(await fetchSessions());
          } catch (err) {
            console.error('Failed to refresh chat sessions:', err);
          }
        }
      }
      setMessages((prev) => [...prev, {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: typeof data.reply === 'string' ? data.reply : '',
        timestamp: new Date(),
      }]);
    } catch (err) {
      console.error('Failed to send message:', err);
      const response = (err as { response?: { status?: number; data?: { message?: unknown } } }).response;
      if (response?.status === 503 && typeof response.data?.message === 'string') {
        setUnavailableMessage(response.data.message);
      }
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([welcomeMessage()]);
    setSessionId(null);
    setInput('');
    setError(false);
    setUnavailableMessage('');
  };


  const promptList = role === 'patient'
    ? patientPrompts.map((p) => ({ icon: p.icon, label: t(p.textKey) }))
    : (role === 'clinician' ? clinicianPrompts : adminPrompts);

  const isFreshChat = messages.length <= 1 && (messages[0]?.id === 'welcome' || messages.length === 0);

  const filteredSessions = sessions.filter((s) =>
    s.title?.toLowerCase().includes(sessionSearch.trim().toLowerCase()),
  );

  const formatSessionDate = (value?: string) => {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    const sameDay = d.toDateString() === new Date().toDateString();
    return sameDay
      ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <DashboardLayout role={role}>
      <div className="relative flex h-[calc(100dvh-7rem)] sm:h-[calc(100dvh-8.5rem)] min-h-[380px] sm:min-h-[480px] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-surface">
        {/* ── Conversation History Sidebar ── */}
        <aside
          className={`${historyOpen ? 'absolute inset-y-0 start-0 z-20 flex' : 'hidden'} lg:static lg:flex w-72 shrink-0 flex-col border-e border-slate-200/90 bg-slate-50`}
        >
          <div className="p-3.5 border-b border-slate-200/80 space-y-3">
            <button
              type="button"
              onClick={() => { clearChat(); setHistoryOpen(false); }}
              className="btn-primary w-full text-sm !py-2.5"
            >
              <Plus className="w-4 h-4" /> New conversation
            </button>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={sessionSearch}
                onChange={(e) => setSessionSearch(e.target.value)}
                placeholder="Search conversations"
                aria-label="Search conversations"
                className="input-field !ps-9 !py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5">
            <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.11em] text-slate-400">
              Recent
            </div>
            {loadingSessions && sessions.length === 0 && (
              <div className="space-y-2 p-1">
                {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-11" />)}
              </div>
            )}
            {!loadingSessions && filteredSessions.length === 0 && (
              <p className="px-2 py-6 text-center text-xs text-slate-500">
                {sessions.length === 0 ? 'No conversations yet. Ask your first question.' : 'No matching conversations.'}
              </p>
            )}
            <div className="space-y-0.5">
              {filteredSessions.map((s) => {
                const active = s.id === sessionId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={loading}
                    onClick={() => { void selectSession(s.id); setHistoryOpen(false); }}
                    className={`group relative w-full flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-start transition-colors disabled:opacity-60 ${
                      active
                        ? 'bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                        : 'border border-transparent hover:bg-slate-200/55'
                    }`}
                  >
                    {active && <span aria-hidden="true" className="absolute start-0 top-2 bottom-2 w-[3px] rounded-e-full bg-[#0f766e]" />}
                    <MessageSquare className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-[#0f766e]' : 'text-slate-400'}`} />
                    <div className="min-w-0 flex-1">
                      <div className={`truncate text-[13px] ${active ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>
                        {s.title || 'Untitled conversation'}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{formatSessionDate(s.updatedAt)}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {historyOpen && (
          <button
            type="button"
            aria-label="Close conversation list"
            onClick={() => setHistoryOpen(false)}
            className="absolute inset-0 z-10 bg-slate-900/30 lg:hidden"
          />
        )}

        {/* ── Chat Thread ── */}
        <section className="flex min-w-0 flex-1 flex-col bg-white" aria-label={heroTitle}>
          <header className="flex items-center gap-3 border-b border-slate-200/90 px-4 sm:px-5 py-3 shrink-0">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              aria-label="Open conversation list"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <span className="w-9 h-9 rounded-xl bg-[#0f766e] flex items-center justify-center shrink-0">
              <Bot className="w-[18px] h-[18px] text-white" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-sm sm:text-base font-bold text-slate-900 truncate">{heroTitle}</h1>
              <p className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="truncate">{heroSubtitle}</span>
              </p>
            </div>
            <button type="button" onClick={clearChat} className="btn-ghost text-xs whitespace-nowrap">
              <RefreshCw className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{t('pages.chat.clear')}</span>
            </button>
          </header>

          {error && (
            <div role="alert" className="mx-4 sm:mx-5 mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 shrink-0">
              <AlertTriangle className="mt-0.5 w-4 h-4 shrink-0" />
              <div>
                <div className="font-semibold">{t('errors.sectionTitle')}</div>
                {unavailableMessage ? (
                  <div className="mt-0.5 text-sm leading-relaxed"><FormattedAiText text={unavailableMessage} /></div>
                ) : (
                  <p className="mt-0.5">{t('errors.description')}</p>
                )}
              </div>
            </div>
          )}

          <div ref={scrollRef} className="flex-1 overflow-y-auto bg-slate-50/60 px-4 sm:px-6 py-5">
            <div className="mx-auto w-full max-w-3xl space-y-5">
              {messages.map((msg) => {
                const mine = msg.role === 'user';
                return (
                  <div key={msg.id} className={`flex items-end gap-2.5 ${mine ? 'flex-row-reverse' : ''}`}>
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold ${
                        mine ? 'bg-slate-800 text-white' : 'bg-[#0f766e] text-white'
                      }`}
                    >
                      {mine ? (displayName[0]?.toUpperCase() || <User className="w-4 h-4" />) : <Bot className="w-4 h-4" />}
                    </span>
                    <div className={`flex max-w-[82%] flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          mine
                            ? 'bg-[#0f766e] text-white rounded-ee-md'
                            : 'bg-white text-slate-800 border border-slate-200/90 rounded-es-md shadow-surface'
                        }`}
                      >
                        {mine ? (
                          <span className="whitespace-pre-wrap">{msg.content}</span>
                        ) : (
                          <FormattedAiText text={msg.content} />
                        )}
                      </div>
                      <span className="mt-1 px-1 text-[10px] text-slate-400">
                        {mine ? 'You' : 'HealthSphere AI'} · {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-end gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-[#0f766e] flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-white" />
                  </span>
                  <div className="rounded-2xl rounded-es-md border border-slate-200/90 bg-white px-4 py-3 shadow-surface">
                    <div className="flex items-center gap-1" aria-label={t('coverage.chat.thinking')} role="status">
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"
                          style={{ animationDelay: `${i * 0.15}s` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {isFreshChat && !loading && (
                <div className="pt-2">
                  <p className="mb-2.5 text-xs font-semibold text-slate-500">{t('coverage.chat.suggested')}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {promptList.map((p, i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => sendMessage(p.label)}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-3 text-start text-[13px] text-slate-700 hover:border-slate-300 hover:bg-white hover:shadow-surface transition-all"
                      >
                        <p.icon className="w-4 h-4 mt-0.5 text-[#0f766e] shrink-0" />
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Composer */}
          <footer className="border-t border-slate-200/90 bg-white px-4 sm:px-6 py-3.5 shrink-0">
            <div className="mx-auto w-full max-w-3xl">
              <div className="flex items-end gap-2 rounded-2xl border border-slate-300/85 bg-white p-2 focus-within:border-teal-700 focus-within:ring-2 focus-within:ring-teal-700/15 transition-all">
                <textarea
                  rows={1}
                  aria-label={inputPlaceholder}
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage();
                    }
                  }}
                  placeholder={inputPlaceholder}
                  disabled={loading || loadingSessions}
                  className="max-h-[140px] min-h-[40px] flex-1 resize-none !border-0 !ring-0 bg-transparent px-2.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:!ring-0 !shadow-none"
                />
                <button
                  type="button"
                  aria-label={t('common.send')}
                  title={t('common.send')}
                  onClick={() => sendMessage()}
                  disabled={loading || loadingSessions || !input.trim()}
                  className="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-xl bg-[#0f766e] text-white hover:bg-[#115e59] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 rtl:-scale-x-100" />}
                </button>
              </div>
              <p className="mt-2 text-center text-[11px] text-slate-500">
                {t('coverage.chat.disclaimer')}
              </p>
            </div>
          </footer>
        </section>
      </div>
    </DashboardLayout>
  );
}
