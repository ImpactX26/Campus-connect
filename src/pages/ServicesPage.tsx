import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useCampus } from '../contexts/CampusContext';
import { FeedbackEntry } from '../types/campus';

export function ServicesPage() {
  const { state, session, addAppointment, advanceServiceQueue, addFeedback, setActiveRoute } = useCampus();
  const [tab, setTab] = useState<'directory' | 'appointments' | 'feedback'>('directory');

  // Appointment form
  const [visitorName, setVisitorName] = useState(session.name);
  const [serviceName, setServiceName] = useState(state.services[0]?.name || '');
  const [slot, setSlot] = useState('10:30 AM');
  const [purpose, setPurpose] = useState('');

  // Anonymous feedback
  const [fbCat, setFbCat] = useState<FeedbackEntry['category']>('Infrastructure');
  const [fbRating, setFbRating] = useState(5);
  const [fbMessage, setFbMessage] = useState('');

  const handleBookAppt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim() || !purpose.trim()) return;
    addAppointment({
      visitorName: visitorName.trim(),
      department: 'Administration',
      serviceName,
      date: '2026-12-30',
      slot,
      purpose: purpose.trim(),
    });
    setPurpose('');
  };

  const handleFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbMessage.trim()) return;
    addFeedback({ category: fbCat, rating: fbRating, message: fbMessage.trim() });
    setFbMessage('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-2xl text-zinc-950 dark:text-white">
            Student Services & Virtual Queues
          </h2>
          <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
            Required documents, live queue counters, visitor appointments, and anonymous feedback.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl border border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-900 self-start">
          {(
            [
              { id: 'directory', label: 'Directory & Queues' },
              { id: 'appointments', label: 'Appointments' },
              { id: 'feedback', label: 'Feedback' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                tab === t.id ? 'text-white' : 'text-zinc-700 dark:text-zinc-300'
              }`}
            >
              {tab === t.id && (
                <motion.span
                  layoutId="services-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-zinc-900 dark:bg-white"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'directory' && (
        <div className="grid md:grid-cols-2 gap-4">
          {state.services.map((srv) => (
            <div
              key={srv.id}
              className="rounded-2xl spatial-slab p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11.5px] font-mono text-zinc-600 dark:text-zinc-300">
                    {srv.roomCode} · Floor {srv.floor} · {srv.hours}
                  </div>
                  <h3 className="font-display font-semibold text-[16px] text-zinc-950 dark:text-white mt-0.5">
                    {srv.name}
                  </h3>
                  <div className="text-[12px] text-zinc-700 dark:text-zinc-300 mt-0.5">
                    Officer: {srv.officer} · {srv.contact}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRoute('explorer', srv.buildingId)}
                  className="text-[12px] font-medium text-zinc-950 dark:text-white hover:underline shrink-0"
                >
                  Map
                </button>
              </div>

              <div className="pt-3 border-t border-zinc-300 dark:border-white/[0.07]">
                <div className="text-[11.5px] text-zinc-600 dark:text-zinc-300 mb-1">Required documents</div>
                <div className="text-[12.5px] text-zinc-800 dark:text-zinc-200">
                  {srv.requiredDocuments.join(' · ')}
                </div>
              </div>

              {srv.queueServing !== undefined && srv.queueTotal !== undefined && (
                <div className="pt-3 border-t border-zinc-300 dark:border-white/[0.07] flex items-center justify-between">
                  <div className="tabular-nums">
                    <span className="text-[11.5px] text-zinc-600 dark:text-zinc-300">Queue serving </span>
                    <span className="font-mono font-semibold text-[15px] text-zinc-950 dark:text-white">
                      #{srv.queueServing}
                    </span>
                    <span className="text-[12px] text-zinc-700 dark:text-zinc-300"> / {srv.queueTotal} · ~{srv.avgWaitMins} min</span>
                  </div>
                  {(session.role === 'staff' || session.role === 'admin') && (
                    <button
                      type="button"
                      onClick={() => advanceServiceQueue(srv.id)}
                      className="px-3 py-1 rounded-lg spatial-btn-primary text-[12px] font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200"
                    >
                      Call Next
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'appointments' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleBookAppt}
            className="rounded-2xl spatial-slab p-6 space-y-4 h-fit"
          >
            <h3 className="font-display font-semibold text-[15.5px]">Schedule Visitor Appointment</h3>
            <input
              type="text"
              required
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              placeholder="Visitor full name"
              className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]"
            />
            <select
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]"
            >
              {state.services.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
            <select
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]"
            >
              <option>09:30 AM</option>
              <option>10:30 AM</option>
              <option>11:30 AM</option>
              <option>02:00 PM</option>
              <option>03:30 PM</option>
            </select>
            <input
              type="text"
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Reason for visit"
              className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]"
            />
            <button type="submit" className="w-full h-10 rounded-lg spatial-btn-primary text-[13.5px] font-medium">
              Request Appointment & Queue Token
            </button>
          </form>

          <div className="rounded-2xl spatial-slab divide-y divide-zinc-300 dark:divide-white/[0.06] h-fit">
            {state.appointments.map((a) => (
              <div key={a.id} className="p-5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-medium text-zinc-950 dark:text-white">{a.serviceName}</div>
                  <div className="text-[12px] text-zinc-700 dark:text-zinc-300">
                    {a.visitorName} · {a.date} at {a.slot}
                  </div>
                </div>
                <div className="text-right font-mono text-[13px] font-semibold text-zinc-950 dark:text-white">
                  {a.ticketCode}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'feedback' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleFeedback}
            className="rounded-2xl spatial-slab p-6 space-y-4 h-fit"
          >
            <div>
              <h3 className="font-display font-semibold text-[15.5px]">Anonymous Campus Feedback</h3>
              <p className="text-[12px] text-zinc-700 dark:text-zinc-300 mt-0.5">
                Identity is never attached to submitted entries.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={fbCat}
                onChange={(e) => setFbCat(e.target.value as FeedbackEntry['category'])}
                className="h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]"
              >
                <option>Infrastructure</option>
                <option>Academic</option>
                <option>Faculty</option>
                <option>Canteen</option>
                <option>Facilities</option>
                <option>General</option>
              </select>
              <select
                value={fbRating}
                onChange={(e) => setFbRating(Number(e.target.value))}
                className="h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} / 5 Rating</option>
                ))}
              </select>
            </div>
            <textarea
              required
              rows={4}
              value={fbMessage}
              onChange={(e) => setFbMessage(e.target.value)}
              placeholder="Share suggestions or issues…"
              className="w-full p-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] resize-none"
            />
            <button type="submit" className="w-full h-10 rounded-lg spatial-btn-primary text-[13.5px] font-medium">
              Submit Anonymously
            </button>
          </form>

          <div className="rounded-2xl spatial-slab divide-y divide-zinc-300 dark:divide-white/[0.06] h-fit">
            {state.feedback.map((f) => (
              <div key={f.id} className="p-5 space-y-1">
                <div className="flex items-center justify-between text-[11.5px] text-zinc-700 dark:text-zinc-300">
                  <span>{f.category} · {f.date}</span>
                  <span className="font-mono">{f.rating}/5</span>
                </div>
                <p className="text-[13px] text-zinc-900 dark:text-zinc-100 leading-relaxed">{f.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
