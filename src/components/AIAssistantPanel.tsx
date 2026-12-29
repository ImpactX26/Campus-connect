import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Check, Copy, Send, Trash2, X } from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';
import { NavRoute } from '../types/campus';
import { resolveLocalCampusQuery } from '../lib/perf';
import { aiRateLimiter, aiResponseCache } from '../lib/aiCache';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'local' | 'cache' | 'ai';
  action?: { label: string; target: NavRoute; buildingId?: string } | null;
  error?: boolean;
}

const SUGGESTIONS = [
  'Where is Block A and the Central Library?',
  'Which Namma Metro station is closest to DSATM?',
  'What documents are needed for SSP scholarship?',
  'What events are coming up at DSATM?',
];

export function AIAssistantPanel() {
  const { state, session, aiOpen, setAiOpen, setActiveRoute, recordAiMetric } = useCampus();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  // Cancel any in-flight request on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const appendAssistant = (
    content: string,
    source: ChatMessage['source'],
    action?: ChatMessage['action'],
    error = false
  ) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `${source || 'a'}-${Date.now()}`,
        role: 'assistant',
        content,
        source,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        action: action || null,
        error,
      },
    ]);
  };

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    // 1. Fast local deterministic lookup (0 network cost, instant response)
    const localHit = resolveLocalCampusQuery(text, state);
    if (localHit) {
      recordAiMetric('localHits');
      appendAssistant(localHit.reply, 'local', localHit.action);
      return;
    }

    // 2. Bounded in-memory TTL cache lookup
    const cacheKey = `${session.role}:${text.toLowerCase()}`;
    const cached = aiResponseCache.get(cacheKey);
    if (cached) {
      recordAiMetric('cacheHits');
      appendAssistant(cached.reply, 'cache', cached.action);
      return;
    }

    // 3. Client-side rate limit guard before calling Gemini proxy
    const rate = aiRateLimiter.canProceed();
    if (!rate.allowed) {
      appendAssistant(
        `Rate limit reached to protect quota. Please try again in ${rate.retryAfterSec}s.`,
        undefined,
        null,
        true
      );
      return;
    }

    // Abort any obsolete request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);

    // Compact grounded context from live app state
    const campusContext = {
      campus: state.profile.name,
      buildings: state.buildings.map((b) => ({
        id: b.id,
        code: b.code,
        name: b.name,
        hours: b.hours,
      })),
      services: state.services.map((s) => ({
        name: s.name,
        roomCode: s.roomCode,
        hours: s.hours,
        requiredDocuments: s.requiredDocuments,
      })),
      events: state.events.slice(0, 4).map((e) => ({ title: e.title, date: e.date, venue: e.venue })),
      emergencyContacts: state.emergencyResources.slice(0, 4).map((er) => ({
        name: er.name,
        location: er.location,
        contact: er.contact,
      })),
    };

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          userRole: session.role,
          history: messages.slice(-4).map((m) => ({ role: m.role, content: m.content })),
          campusContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        appendAssistant(data?.error || 'Could not reach CampusConnect AI right now.', undefined, null, true);
      } else {
        recordAiMetric('geminiCalls');
        aiResponseCache.set(cacheKey, { reply: data.reply, action: data.action || null });
        appendAssistant(data.reply, 'ai', data.action || null);
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      appendAssistant(
        'Network error while reaching the AI assistant endpoint. Check server connection and retry.',
        undefined,
        null,
        true
      );
    } finally {
      setLoading(false);
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const sourceLabel = (source?: ChatMessage['source']) => {
    if (source === 'local') return 'Instant local lookup';
    if (source === 'cache') return 'Cached response';
    if (source === 'ai') return 'Gemini AI';
    return null;
  };

  return (
    <AnimatePresence>
      {aiOpen && (
        <motion.aside
          aria-label="CampusConnect AI Assistant"
          initial={{ opacity: 0, scale: 0.28, y: 36 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.42, y: 24 }}
          transition={{ type: 'spring', stiffness: 370, damping: 19, mass: 0.68 }}
          style={{ transformOrigin: 'bottom right' }}
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 w-[calc(100vw-2rem)] max-w-[400px] h-[560px] max-h-[calc(100vh-7rem)] rounded-[30px] spatial-slab bubble-feature-shell flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-5 py-3.5 min-h-[64px] flex items-center justify-between border-b border-zinc-300 dark:border-white/[0.08] shrink-0">
            <div>
              <div className="font-display font-semibold text-[14.5px] text-zinc-950 dark:text-white">
                CampusConnect AI
              </div>
              <div className="text-[11px] text-zinc-700 dark:text-zinc-300">
                Local fast-path + cached Gemini proxy
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    abortRef.current?.abort();
                    setLoading(false);
                    setMessages([]);
                  }}
                  aria-label="Clear conversation"
                  className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-slate-800 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-white/[0.06] transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  abortRef.current?.abort();
                  setAiOpen(false);
                }}
                aria-label="Close AI Assistant"
                className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-slate-800 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-white/[0.06] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="space-y-4 pt-4">
                <p className="text-[13.5px] leading-relaxed text-zinc-800 dark:text-zinc-200">
                  Common DSATM questions resolve instantaneously on-device. Complex queries use the cached Gemini backend.
                </p>
                <div className="space-y-2">
                  <div className="text-[11.5px] font-medium text-zinc-700 dark:text-zinc-300">Suggested prompts</div>
                  {SUGGESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="w-full text-left px-3 py-2.5 rounded-xl border border-zinc-300 dark:border-white/[0.08] bg-zinc-100/70 dark:bg-white/[0.02] hover:bg-zinc-200 dark:hover:bg-white/[0.05] text-[13px] text-zinc-900 dark:text-zinc-100 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-[13.5px] leading-relaxed ${
                      msg.role === 'user'
                        ? 'spatial-btn-primary rounded-br-sm'
                        : msg.error
                          ? 'bg-zinc-100 text-zinc-950 border-2 border-zinc-900 dark:bg-zinc-900 dark:text-white dark:border-white rounded-bl-sm'
                          : 'bg-zinc-200 dark:bg-white/[0.06] text-zinc-950 dark:text-white rounded-bl-sm'
                    }`}
                  >
                    {msg.content}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[10.5px] text-zinc-700 dark:text-zinc-300 px-1">
                    <span>{msg.timestamp}</span>
                    {sourceLabel(msg.source) && (
                      <span className="text-zinc-950 dark:text-white font-semibold">
                        · {sourceLabel(msg.source)}
                      </span>
                    )}
                    {msg.role === 'assistant' && !msg.error && (
                      <button
                        type="button"
                        onClick={() => copyText(msg.id, msg.content)}
                        className="hover:text-slate-700 dark:hover:text-zinc-100 inline-flex items-center gap-1"
                        aria-label="Copy response"
                      >
                        {copiedId === msg.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedId === msg.id ? 'Copied' : 'Copy'}
                      </button>
                    )}
                  </div>
                  {msg.action && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveRoute(msg.action!.target, msg.action!.buildingId);
                        if (window.innerWidth < 1024) setAiOpen(false);
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900/10 dark:bg-white/12 hover:bg-zinc-900/20 dark:hover:bg-white/20 text-zinc-950 dark:text-white text-[12px] font-medium transition-colors"
                    >
                      <span>{msg.action.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
            {loading && (
              <div className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-zinc-200 dark:bg-white/[0.06] w-fit">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 border-t border-zinc-300 dark:border-white/[0.08] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask CampusConnect AI…"
              className="flex-1 h-10 px-3.5 rounded-xl border border-zinc-300 dark:border-white/[0.09] bg-zinc-100 dark:bg-white/[0.03] text-[13.5px] text-zinc-950 dark:text-white placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:focus:border-white"
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.94 }}
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 rounded-xl bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 text-white dark:text-zinc-950 flex items-center justify-center transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </motion.button>
          </form>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
