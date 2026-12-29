import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Bookmark, Bus, Calendar, Check, MapPin, ShieldAlert } from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';
import {
  Announcement,
  IncidentReport,
  LostFoundItem,
  MaintenanceRequest,
} from '../types/campus';

/* ---------------- LOST & FOUND ---------------- */
export function LostFoundPage() {
  const { state, session, addLostFound, updateLostFoundStatus } = useCampus();
  const [filter, setFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [kind, setKind] = useState<'lost' | 'found'>('lost');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [desc, setDesc] = useState('');

  const items = state.lostFound.filter((i) => filter === 'all' || i.kind === filter);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;
    addLostFound({
      kind,
      title: title.trim(),
      category: 'General',
      location: location.trim(),
      date: new Date().toISOString().slice(0, 10),
      description: desc.trim() || 'Submitted via CampusConnect Lost & Found.',
      contactDesk: 'Safety Post · Desk 1',
    });
    setTitle('');
    setLocation('');
    setDesc('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-2xl">Lost & Found</h2>
          <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
            Private ownership verification handled directly by Safety Post Desk 1.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-white/[0.08] self-start">
          {(['all', 'lost', 'found'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`px-3 py-1 rounded-md text-[12px] font-medium capitalize ${
                filter === k ? 'spatial-btn-primary' : 'text-zinc-700 dark:text-zinc-300'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={submit} className="rounded-2xl spatial-slab p-6 space-y-3 h-fit">
          <h3 className="font-display font-semibold text-[15px]">Report an item</h3>
          <div className="grid grid-cols-2 gap-2">
            {(['lost', 'found'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`py-2 rounded-lg text-[12.5px] font-medium capitalize border ${
                  kind === k ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950' : 'border-zinc-300 dark:border-white/[0.1] text-zinc-700 dark:text-zinc-300'
                }`}
              >
                {k} item
              </button>
            ))}
          </div>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Item name" className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]" />
          <input required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Last seen / found location" className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]" />
          <textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Identifying notes (avoid sensitive IDs)" className="w-full p-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] resize-none" />
          <button type="submit" className="w-full h-10 rounded-lg spatial-btn-primary text-[13px] font-medium">
            Submit Report
          </button>
        </form>

        <div className="lg:col-span-2 rounded-2xl spatial-slab divide-y divide-zinc-300 dark:divide-white/[0.06] h-fit">
          {items.map((item) => (
            <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11.5px] text-zinc-700 dark:text-zinc-300">
                  {item.kind.toUpperCase()} · {item.date} · {item.location}
                </div>
                <div className="text-[15px] font-medium">{item.title}</div>
                <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300">{item.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[12px] font-medium text-zinc-800 dark:text-zinc-200">{item.status}</span>
                {item.status === 'Reported' && (
                  <button
                    type="button"
                    onClick={() => updateLostFoundStatus(item.id, 'Claim submitted')}
                    className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-white/[0.1] text-[11.5px] hover:bg-zinc-200 dark:hover:bg-white/[0.06]"
                  >
                    Submit claim
                  </button>
                )}
                {(session.role === 'staff' || session.role === 'admin') && item.status !== 'Returned' && (
                  <button
                    type="button"
                    onClick={() => updateLostFoundStatus(item.id, 'Returned' as LostFoundItem['status'])}
                    className="px-2.5 py-1 rounded-md spatial-btn-primary text-[11.5px]"
                  >
                    Mark returned
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- MARKETPLACE ---------------- */
export function MarketplacePage() {
  const { state, addListing, toggleSaveListing, markListingSold, pushToast } = useCampus();
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [dept, setDept] = useState('Computer Science');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !price) return;
    addListing({
      title: title.trim(),
      price: Number(price),
      category: 'Student Item',
      department: dept,
      condition: 'Good',
      description: 'Peer-to-peer campus listing. Verify item in person before exchanging.',
    });
    setTitle('');
    setPrice('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-semibold text-2xl">Student Marketplace</h2>
        <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
          Peer-to-peer campus listings. No automated payment transactions are simulated.
        </p>
      </div>

      <form onSubmit={submit} className="rounded-2xl spatial-slab p-4 flex flex-col sm:flex-row gap-3">
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Item title (e.g. Graphing calculator)" className="flex-1 h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]" />
        <input required type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price (₹)" className="sm:w-28 h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]" />
        <select value={dept} onChange={(e) => setDept(e.target.value)} className="h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]">
          <option>CSE</option>
          <option>ISE</option>
          <option>AI &amp; ML</option>
          <option>ECE</option>
          <option>Mechanical</option>
          <option>B.Arch</option>
        </select>
        <button type="submit" className="h-10 px-4 rounded-lg spatial-btn-primary text-[13px] font-medium whitespace-nowrap">
          Post listing
        </button>
      </form>

      <div className="grid md:grid-cols-3 gap-4">
        {state.marketplace.map((m) => (
          <div key={m.id} className={`rounded-2xl spatial-slab overflow-hidden flex flex-col ${m.sold ? 'opacity-60' : ''}`}>
            {m.imageUrl && (
              <img src={m.imageUrl} alt={m.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-44 w-full object-cover" />
            )}
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11.5px] text-zinc-700 dark:text-zinc-300">
                  {m.department} · {m.condition} · {m.postedAt}
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display font-semibold text-[15px]">{m.title}</h3>
                  <span className="font-mono font-semibold text-[15px] tabular-nums">₹{m.price}</span>
                </div>
                <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300 leading-relaxed">{m.description}</p>
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-zinc-300 dark:border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => pushToast(`Contact request logged for ${m.sellerName} (demo)`, 'info')}
                  disabled={m.sold}
                  className="flex-1 h-9 rounded-lg bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 text-white dark:text-zinc-950 text-[12.5px] font-medium"
                >
                  {m.sold ? 'Sold' : 'Contact seller'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleSaveListing(m.id)}
                  aria-label="Save listing"
                  className={`h-9 w-9 rounded-lg border flex items-center justify-center ${m.saved ? 'border-zinc-900 dark:border-white text-zinc-950 dark:text-white' : 'border-zinc-300 dark:border-white/[0.1] text-zinc-600 dark:text-zinc-300'}`}
                >
                  <Bookmark className="w-4 h-4" fill={m.saved ? 'currentColor' : 'none'} />
                </button>
                {!m.sold && (
                  <button
                    type="button"
                    onClick={() => markListingSold(m.id)}
                    className="h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] text-[11.5px] text-zinc-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white"
                  >
                    Sold
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- MAINTENANCE ---------------- */
export function MaintenancePage() {
  const { state, session, addMaintenance, updateMaintenanceStatus } = useCampus();
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<MaintenanceRequest['category']>('Equipment');
  const [priority, setPriority] = useState<MaintenanceRequest['priority']>('Medium');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;
    addMaintenance({ title: title.trim(), location: location.trim(), category, priority, description: 'Submitted via Smart Maintenance.' });
    setTitle('');
    setLocation('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-semibold text-2xl">Smart Maintenance</h2>
        <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
          Report electrical, lab, network, or facility issues and track live resolution status.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={submit} className="rounded-2xl spatial-slab p-6 space-y-3 h-fit">
          <h3 className="font-display font-semibold text-[15px]">New Ticket</h3>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short issue summary" className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]" />
          <input required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Building / floor / room" className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]" />
          <div className="grid grid-cols-2 gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value as MaintenanceRequest['category'])} className="h-10 px-2 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]">
              {['Electrical', 'Water', 'Equipment', 'Furniture', 'Cleaning', 'Internet', 'Lab'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select value={priority} onChange={(e) => setPriority(e.target.value as MaintenanceRequest['priority'])} className="h-10 px-2 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]">
              {['Low', 'Medium', 'High', 'Urgent'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="w-full h-10 rounded-lg spatial-btn-primary text-[13px] font-medium">
            Submit Ticket
          </button>
        </form>

        <div className="lg:col-span-2 rounded-2xl spatial-slab divide-y divide-zinc-300 dark:divide-white/[0.06] h-fit">
          {state.maintenance.map((m) => (
            <div key={m.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11.5px] text-zinc-700 dark:text-zinc-300">
                  {m.category} · {m.priority} priority · {m.location}
                </div>
                <div className="text-[14.5px] font-medium">{m.title}</div>
                <div className="text-[12px] text-zinc-600 dark:text-zinc-300">Assigned: {m.assignedTo} · {m.reportedAt}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[12px] font-medium text-zinc-800 dark:text-zinc-200">{m.status}</span>
                {(session.role === 'staff' || session.role === 'admin') && m.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() =>
                      updateMaintenanceStatus(
                        m.id,
                        m.status === 'Submitted' ? 'In progress' : 'Resolved',
                        session.name
                      )
                    }
                    className="px-3 py-1 rounded-md spatial-btn-primary text-[11.5px] font-medium"
                  >
                    {m.status === 'Submitted' ? 'Start work' : 'Mark resolved'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- EQUIPMENT ---------------- */
export function EquipmentPage() {
  const { state, requestEquipmentLoan, returnEquipmentLoan } = useCampus();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-semibold text-2xl">Equipment Borrowing</h2>
        <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
          Check real-time catalogue inventory, request lab kits, and track returns.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {state.equipment.map((eq) => (
          <div key={eq.id} className="rounded-2xl spatial-slab p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11.5px] text-zinc-600 dark:text-zinc-300">{eq.category} · {eq.location}</div>
              <div className="font-display font-semibold text-[15px]">{eq.name}</div>
              <div className="text-[12.5px] font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                {eq.availableQty} / {eq.totalQty} available · {eq.condition}
              </div>
            </div>
            <button
              type="button"
              disabled={eq.availableQty <= 0}
              onClick={() => requestEquipmentLoan(eq.id)}
              className="w-full h-9 rounded-lg bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 text-white dark:text-zinc-950 text-[12.5px] font-medium"
            >
              {eq.availableQty > 0 ? 'Borrow (7 days)' : 'Out of stock'}
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl spatial-slab overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-300 dark:border-white/[0.07] font-display font-semibold text-[14.5px]">
          Loan History
        </div>
        <div className="divide-y divide-zinc-300 dark:divide-white/[0.06]">
          {state.equipmentLoans.map((ln) => (
            <div key={ln.id} className="px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-medium">{ln.equipmentName}</div>
                <div className="text-[12px] text-zinc-700 dark:text-zinc-300">
                  {ln.borrower} · Issued {ln.issuedDate} · Due {ln.dueDate}
                </div>
              </div>
              {ln.status === 'Issued' ? (
                <button
                  type="button"
                  onClick={() => returnEquipmentLoan(ln.id)}
                  className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] text-[12px] hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                >
                  Confirm return
                </button>
              ) : (
                <span className="text-[12px] text-zinc-950 dark:text-white font-semibold font-medium">Returned</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- TIMETABLE ---------------- */
export function TimetablePage() {
  const { state, setActiveRoute } = useCampus();
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-semibold text-2xl">Weekly Timetable</h2>
        <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
          Click any session to locate the room inside Campus Explorer.
        </p>
      </div>

      <div className="grid md:grid-cols-5 gap-4">
        {days.map((day) => {
          const slots = state.timetable.filter((s) => s.day === day);
          return (
            <div key={day} className="space-y-3">
              <div className="font-display font-semibold text-[13.5px] text-zinc-700 dark:text-zinc-300 pb-2 border-b border-zinc-300 dark:border-white/[0.08]">
                {day}
              </div>
              {slots.length === 0 ? (
                <div className="text-[12px] text-zinc-600 dark:text-zinc-300 py-4">No scheduled sessions</div>
              ) : (
                slots.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveRoute('explorer', s.buildingId)}
                    className="w-full text-left p-3.5 rounded-xl spatial-slab spatial-slab-interactive space-y-1"
                  >
                    <div className="font-mono text-[11px] tabular-nums text-zinc-950 dark:text-white">
                      {s.start} – {s.end}
                    </div>
                    <div className="text-[13px] font-medium leading-snug">{s.subject}</div>
                    <div className="text-[11.5px] text-zinc-700 dark:text-zinc-300">
                      {s.roomCode} · {s.type}
                    </div>
                  </button>
                ))
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- ANNOUNCEMENTS ---------------- */
export function AnnouncementsPage() {
  const { state, session, markAnnouncementRead, addAnnouncement } = useCampus();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [cat, setCat] = useState<Announcement['category']>('Campus');

  const canPost = session.role === 'faculty' || session.role === 'admin';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    addAnnouncement({ title: title.trim(), body: body.trim(), category: cat, author: session.name });
    setTitle('');
    setBody('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-semibold text-2xl">Announcements</h2>
        <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
          Campus-wide, department, event, and emergency notices.
        </p>
      </div>

      {canPost && (
        <form onSubmit={submit} className="rounded-2xl spatial-slab p-5 space-y-3">
          <div className="font-display font-semibold text-[14.5px]">Publish Update</div>
          <div className="grid sm:grid-cols-3 gap-3">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Announcement headline" className="sm:col-span-2 h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]" />
            <select value={cat} onChange={(e) => setCat(e.target.value as Announcement['category'])} className="h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]">
              <option>Campus</option>
              <option>Department</option>
              <option>Academic</option>
              <option>Event</option>
              <option>Emergency</option>
            </select>
          </div>
          <textarea required rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Announcement details…" className="w-full p-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] resize-none" />
          <button type="submit" className="h-9 px-4 rounded-lg spatial-btn-primary text-[13px] font-medium">
            Publish
          </button>
        </form>
      )}

      <div className="rounded-2xl spatial-slab divide-y divide-zinc-300 dark:divide-white/[0.06]">
        {state.announcements.map((an) => (
          <div key={an.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <div className="text-[11.5px] text-zinc-700 dark:text-zinc-300">
                {an.category} · {an.author} · {an.date}
              </div>
              <h3 className="font-display font-semibold text-[15.5px]">{an.title}</h3>
              <p className="text-[13px] text-zinc-800 dark:text-zinc-200 leading-relaxed">{an.body}</p>
            </div>
            {!an.read ? (
              <button
                type="button"
                onClick={() => markAnnouncementRead(an.id)}
                className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] text-[12px] font-medium text-zinc-950 dark:text-white hover:bg-zinc-900/10 dark:bg-white/12 shrink-0"
              >
                Mark read
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[12px] text-zinc-600 dark:text-zinc-300 shrink-0">
                <Check className="w-3.5 h-3.5" /> Read
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- EVENTS ---------------- */
export function EventsPage() {
  const { state, toggleEventRegistration, setActiveRoute } = useCampus();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-semibold text-2xl">Campus Events</h2>
        <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
          Hackathons, workshops, keynotes, and live seat counts.
        </p>
      </div>
      <div className="grid md:grid-cols-3 gap-5">
        {state.events.map((ev) => (
          <div key={ev.id} className="rounded-2xl spatial-slab p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <div className="text-[11.5px] text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>{ev.date} · {ev.time}</span>
              </div>
              <h3 className="font-display font-semibold text-[17px] leading-snug">{ev.title}</h3>
              <p className="text-[13px] text-zinc-700 dark:text-zinc-300 leading-relaxed">{ev.description}</p>
              <button
                type="button"
                onClick={() => setActiveRoute('explorer', ev.buildingId)}
                className="inline-flex items-center gap-1 text-[12.5px] text-zinc-950 dark:text-white hover:underline"
              >
                <MapPin className="w-3.5 h-3.5" />
                {ev.venue}
              </button>
            </div>
            <div className="space-y-2.5 pt-3 border-t border-zinc-300 dark:border-white/[0.07]">
              <div className="flex justify-between text-[12px] font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                <span>{ev.registered} / {ev.capacity} seats</span>
                <span>{Math.round((ev.registered / ev.capacity) * 100)}%</span>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => toggleEventRegistration(ev.id)}
                className={`w-full h-9 rounded-lg text-[13px] font-medium transition-colors ${
                  ev.userRegistered
                    ? 'border border-zinc-300 dark:border-white/[0.12] text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-white/[0.05]'
                    : 'spatial-btn-primary'
                }`}
              >
                {ev.userRegistered ? 'Registered (Cancel)' : 'Register seat'}
              </motion.button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- TRANSPORT & PARKING ---------------- */
export function TransportPage() {
  const { state, setActiveRoute } = useCampus();
  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display font-semibold text-2xl">Transport & Parking</h2>
        <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
          Configured campus shuttle schedules and parking capacities (live sensors not connected in demo mode).
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {state.transport.map((route) => (
          <div key={route.id} className="rounded-2xl spatial-slab p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-semibold text-[16px]">
                <Bus className="w-4 h-4 text-zinc-950 dark:text-white" />
                {route.name}
              </div>
              <span className="font-mono text-[12px] text-zinc-600 dark:text-zinc-300">{route.code}</span>
            </div>
            <div className="text-[12.5px] text-zinc-700 dark:text-zinc-300 tabular-nums">
              {route.firstBus} – {route.lastBus} · Every {route.frequencyMins} mins · {route.contact}
            </div>
            <div className="pt-2 border-t border-zinc-300 dark:border-white/[0.07] text-[12.5px] text-zinc-800 dark:text-zinc-200">
              {route.stops.join(' → ')}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl spatial-slab overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-300 dark:border-white/[0.07] font-display font-semibold text-[15px]">
          Parking Zones
        </div>
        <div className="divide-y divide-zinc-300 dark:divide-white/[0.06]">
          {state.parking.map((pk) => (
            <div key={pk.id} className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-[14px] font-medium">{pk.name}</div>
                <div className="text-[12px] text-zinc-700 dark:text-zinc-300">{pk.category} · {pk.statusNote}</div>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className="font-mono text-[13px] tabular-nums text-zinc-800 dark:text-zinc-200">{pk.capacity} bays</span>
                <button
                  type="button"
                  onClick={() => setActiveRoute('explorer', pk.buildingId)}
                  className="text-[12px] font-medium text-zinc-950 dark:text-white hover:underline"
                >
                  Map
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- EMERGENCY & SAFETY ---------------- */
export function EmergencyPage() {
  const { state, submitIncident, setActiveRoute } = useCampus();
  const [category, setCategory] = useState<IncidentReport['category']>('Safety Hazard');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const handleReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed || !location.trim() || !description.trim()) return;
    submitIncident({ category, location: location.trim(), description: description.trim(), priority: 'High' });
    setLocation('');
    setDescription('');
    setConfirmed(false);
  };

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl border border-zinc-900 bg-zinc-100 flex items-start gap-3 text-[13px] text-zinc-950 dark:border-white/60 dark:bg-zinc-900 dark:text-white">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Demo Safety Console: Emergency dispatch integrations are not connected. Incidents logged here are stored locally for demonstration only.
        </span>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl spatial-slab divide-y divide-zinc-300 dark:divide-white/[0.06] h-fit">
          <div className="px-6 py-4 flex items-center gap-2 font-display font-semibold text-[15px]">
            <ShieldAlert className="w-4 h-4 text-zinc-950 dark:text-white font-semibold" />
            Emergency Resources
          </div>
          {state.emergencyResources.map((er) => (
            <div key={er.id} className="px-6 py-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-medium">{er.name}</div>
                <div className="text-[12px] text-zinc-700 dark:text-zinc-300">
                  {er.kind} · {er.location} · {er.contact}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute('explorer', er.buildingId)}
                className="text-[12px] font-medium text-zinc-950 dark:text-white hover:underline shrink-0"
              >
                Locate
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleReport} className="rounded-2xl spatial-slab p-6 space-y-4 h-fit">
          <h3 className="font-display font-semibold text-[15.5px]">Log Safety Incident (Demo)</h3>
          <select value={category} onChange={(e) => setCategory(e.target.value as IncidentReport['category'])} className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]">
            <option>Safety Hazard</option>
            <option>Medical</option>
            <option>Security</option>
            <option>Fire / Electrical</option>
          </select>
          <input required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Exact building & floor" className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px]" />
          <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Incident details" className="w-full p-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] resize-none" />
          <label className="flex items-start gap-2 text-[12px] text-zinc-800 dark:text-zinc-200 cursor-pointer">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5" />
            <span>I understand this logs a demo record and does not contact real emergency services.</span>
          </label>
          <button type="submit" disabled={!confirmed} className="w-full h-10 rounded-lg bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 disabled:opacity-40 text-white text-[13.5px] font-medium">
            Log Demo Incident
          </button>
          {state.incidents.length > 0 && (
            <div className="pt-3 border-t border-zinc-300 dark:border-white/[0.07] space-y-1.5 text-[12px] text-zinc-700 dark:text-zinc-300">
              {state.incidents.map((inc) => (
                <div key={inc.id}>{inc.reportedAt} · {inc.category} at {inc.location} ({inc.status})</div>
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
