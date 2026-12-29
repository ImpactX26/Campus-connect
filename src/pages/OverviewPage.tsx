import React, { Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  Compass,
  Megaphone,
  MessageSquare,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';
import { HERO_CAMPUS_IMAGE } from '../data/demoCampus';
import { SpatialCard, SpatialHeroStage } from '../components/spatial/SpatialPrimitives';

const AdminDeptChart = lazy(() => import('../components/charts/AdminDeptChart'));

export function OverviewPage() {
  const { state, session, liteMode, setActiveRoute, setAiOpen, markAnnouncementRead } = useCampus();

  const confirmedBookings = state.bookings.filter((b) => b.status === 'Confirmed').length;
  const pendingBookings = state.bookings.filter((b) => b.status === 'Pending').length;
  const openMaintenance = state.maintenance.filter((m) => m.status !== 'Resolved' && m.status !== 'Closed').length;
  const unreadAnnouncements = state.announcements.filter((a) => !a.read);
  const nextClasses = state.timetable.slice(0, 3);

  const firstName = session.name.split(' ')[0];

  const greetingMap = {
    student: `Welcome back, ${firstName}`,
    faculty: `Good evening, ${session.name}`,
    staff: `Operations overview, ${firstName}`,
    admin: `DSATM command, ${firstName}`,
    visitor: `Explore DSATM Campus`,
  };

  const kpis = [
    { label: 'Configured Buildings', value: String(state.buildings.length), sub: `${state.rooms.length} mapped spaces`, route: 'explorer' as const },
    { label: 'Active Bookings', value: String(confirmedBookings), sub: `${pendingBookings} pending approval`, route: 'bookings' as const },
    { label: 'Library Resources', value: String(state.resources.length), sub: `${state.resources.filter((r) => r.bookmarked).length} bookmarked`, route: 'library' as const },
    {
      label: session.role === 'staff' || session.role === 'admin' ? 'Open Maintenance' : 'Unread Updates',
      value: String(session.role === 'staff' || session.role === 'admin' ? openMaintenance : unreadAnnouncements.length),
      sub: session.role === 'staff' || session.role === 'admin' ? 'Tracked tickets' : `${state.events.length} upcoming events`,
      route: session.role === 'staff' || session.role === 'admin' ? ('maintenance' as const) : ('announcements' as const),
    },
  ];

  return (
    <div className="space-y-7 spatial-preserve-3d">
      {/* Multi-Plane Interactive 3D Hero Stage */}
      <SpatialHeroStage
        disabledTilt={liteMode}
        className="min-h-[280px] flex flex-col justify-end p-6 sm:p-10"
        media={
          <>
            <img
              src={HERO_CAMPUS_IMAGE}
              alt="DSATM Kanakapura Road campus courtyard at dusk"
              referrerPolicy="no-referrer"
              decoding="async"
              fetchPriority="high"
              className="w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/35" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-black/30" />
          </>
        }
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-7">
          <div className="max-w-xl space-y-3">
            <p className="text-[12px] font-medium tracking-wide text-zinc-200">
              {state.profile.shortCode} · {state.profile.address}
            </p>
            <h2 className="font-display font-semibold text-3xl sm:text-[42px] tracking-tight text-white leading-[1.08] drop-shadow-[0_6px_24px_rgba(0,0,0,0.45)]">
              {greetingMap[session.role]}
            </h2>
            <p className="text-[14.5px] text-zinc-200 leading-relaxed max-w-lg">
              {session.role === 'visitor'
                ? 'Explore DSATM blocks on Kanakapura Road, inspect the Apple Maps–style 3D campus twin, check bus/metro access, or book a visit.'
                : 'Navigate Block A, B, C, Architecture & Central Library in 3D, check VTU notes, book labs, and query CampusConnect AI.'}
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-3 shrink-0"
            style={liteMode ? undefined : { transform: 'translateZ(18px)' }}
          >
            <button
              type="button"
              onClick={() => setActiveRoute('explorer')}
              className="h-11 px-5 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 border border-white shadow-[0_3px_0_#a1a1aa,0_10px_24px_-8px_rgba(0,0,0,0.65)] active:translate-y-[2px] text-[13.5px] font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-all"
            >
              <Compass className="w-4 h-4" />
              Open Campus Map
            </button>
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="h-11 px-5 rounded-xl spatial-btn-glass text-white text-[13.5px] font-medium inline-flex items-center gap-2 whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" />
              Ask Campus AI
            </button>
          </div>
        </div>
      </SpatialHeroStage>

      {/* Floating 3D Metric Deck */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {kpis.map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={liteMode ? false : { opacity: 0, y: 18, rotateX: 8 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ delay: liteMode ? 0 : idx * 0.055, duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            style={liteMode ? undefined : { transformPerspective: 900 }}
          >
            <SpatialCard
              onClick={() => setActiveRoute(kpi.route)}
              disabledTilt={liteMode}
              tiltStrength={7}
              className="group rounded-2xl p-5 h-full"
            >
              <div className="text-[12px] text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                <span>{kpi.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all text-zinc-950 dark:text-white" />
              </div>
              <div className="mt-2.5 font-display font-bold text-3xl tabular-nums text-zinc-950 dark:text-white tracking-tight">
                {kpi.value}
              </div>
              <div className="mt-1 text-[12px] text-zinc-700 dark:text-zinc-300">{kpi.sub}</div>
            </SpatialCard>
          </motion.div>
        ))}
      </section>

      {/* Main Split 3D Workspace */}
      <div className="grid lg:grid-cols-3 gap-6 lg:gap-7">
        {/* Left 2 Columns: Schedule or Admin Activity Chart */}
        <div className="lg:col-span-2 min-w-0 space-y-6">
          {session.role === 'admin' ? (
            <SpatialCard disabledTilt={liteMode} tiltStrength={2.2} className="rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-display font-semibold text-[16px] text-zinc-950 dark:text-white">
                    Space Utilization by Department
                  </h3>
                  <p className="text-[12.5px] text-zinc-700 dark:text-zinc-300">
                    Sample demo analytics · Room hours booked this week
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRoute('admin')}
                  className="text-[12.5px] font-medium text-zinc-950 dark:text-white hover:underline inline-flex items-center gap-1"
                >
                  Open setup wizard <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <Suspense
                fallback={
                  <div className="h-[240px] w-full rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
                }
              >
                <AdminDeptChart />
              </Suspense>
            </SpatialCard>
          ) : (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-semibold text-[16px] text-zinc-950 dark:text-white">
                  {session.role === 'staff' ? 'Priority Maintenance Queue' : 'Upcoming Classes'}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveRoute(session.role === 'staff' ? 'maintenance' : 'timetable')}
                  className="text-[12.5px] font-medium text-zinc-950 dark:text-white hover:underline inline-flex items-center gap-1"
                >
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="spatial-slab rounded-2xl divide-y divide-zinc-300 dark:divide-white/[0.06] overflow-hidden">
                {session.role === 'staff'
                  ? state.maintenance.slice(0, 3).map((ticket) => (
                      <button
                        key={ticket.id}
                        type="button"
                        onClick={() => setActiveRoute('maintenance')}
                        className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-zinc-900/[0.06] dark:hover:bg-white/[0.04] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium text-zinc-950 dark:text-white truncate">
                            {ticket.title}
                          </div>
                          <div className="text-[12px] text-zinc-700 dark:text-zinc-300 mt-0.5">
                            {ticket.category} · {ticket.location}
                          </div>
                        </div>
                        <span className="text-[12px] font-medium text-zinc-800 dark:text-zinc-200 shrink-0">
                          {ticket.status}
                        </span>
                      </button>
                    ))
                  : nextClasses.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setActiveRoute('explorer', slot.buildingId)}
                        className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-zinc-900/[0.06] dark:hover:bg-white/[0.04] transition-colors group"
                      >
                        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                          <div className="w-12 sm:w-16 shrink-0 font-mono text-[11.5px] sm:text-[12px] tabular-nums text-zinc-700 dark:text-zinc-300">
                            <div className="font-semibold text-zinc-950 dark:text-zinc-100">{slot.start}</div>
                            <div className="text-zinc-700 dark:text-zinc-300">{slot.day}</div>
                          </div>
                          <div className="min-w-0">
                            <div className="text-[14px] font-medium text-zinc-950 dark:text-white group-hover:text-black dark:group-hover:text-white transition-colors truncate">
                              {slot.subject}
                            </div>
                            <div className="text-[12px] text-zinc-700 dark:text-zinc-300 mt-0.5 truncate">
                              {slot.code} · {slot.faculty} · {slot.roomCode}
                            </div>
                          </div>
                        </div>
                        <span className="text-[12px] text-zinc-950 dark:text-white shrink-0 font-medium inline-flex items-center gap-1">
                          Locate <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </button>
                    ))}
              </div>
            </div>
          )}

          {/* Quick 3D Action Slabs */}
          <div className="space-y-3.5">
            <h3 className="font-display font-semibold text-[16px] text-zinc-950 dark:text-white">
              Quick Actions
            </h3>
            <div className="grid sm:grid-cols-2 gap-3.5">
              {[
                { title: 'Book a Study Room', desc: 'Check live slot availability with conflict protection', icon: CalendarClock, route: 'bookings' as const },
                { title: 'Academic Library', desc: 'Browse notes, manuals, and past exam papers', icon: BookOpen, route: 'library' as const },
                { title: 'Report Maintenance', desc: 'Log classroom, lab, or facility repair tickets', icon: Wrench, route: 'maintenance' as const },
                { title: 'Safety & Emergency', desc: 'Locate medical room, AEDs, exits, and contacts', icon: ShieldAlert, route: 'emergency' as const },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <SpatialCard
                    key={action.title}
                    onClick={() => setActiveRoute(action.route)}
                    disabledTilt={liteMode}
                    tiltStrength={6}
                    className="group p-4 rounded-2xl h-full"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl spatial-icon-3d text-zinc-950 dark:text-white flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                        <Icon className="w-[18px] h-[18px]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold text-zinc-950 dark:text-white group-hover:text-black dark:group-hover:text-white transition-colors">
                          {action.title}
                        </div>
                        <p className="text-[12px] text-zinc-700 dark:text-zinc-300 mt-0.5 leading-relaxed">
                          {action.desc}
                        </p>
                      </div>
                    </div>
                  </SpatialCard>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Latest Announcements & Featured 3D Event Card */}
        <div className="min-w-0 space-y-6">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-[16px] text-zinc-950 dark:text-white flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-zinc-950 dark:text-white" />
                Announcements
              </h3>
              <button
                type="button"
                onClick={() => setActiveRoute('announcements')}
                className="text-[12px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white"
              >
                All
              </button>
            </div>
            <div className="spatial-slab rounded-2xl divide-y divide-zinc-300 dark:divide-white/[0.06] overflow-hidden">
              {state.announcements.slice(0, 3).map((an) => (
                <button
                  key={an.id}
                  type="button"
                  onClick={() => markAnnouncementRead(an.id)}
                  className="w-full text-left p-4 hover:bg-zinc-900/[0.06] dark:hover:bg-white/[0.04] transition-colors"
                >
                  <div className="flex items-center justify-between text-[11px] text-zinc-700 dark:text-zinc-300">
                    <span>{an.category} · {an.date}</span>
                    {!an.read && <span className="text-zinc-950 dark:text-white font-semibold">Unread</span>}
                  </div>
                  <div className="text-[13.5px] font-medium text-zinc-950 dark:text-white mt-1">
                    {an.title}
                  </div>
                  <p className="text-[12px] text-zinc-700 dark:text-zinc-300 mt-1 line-clamp-2">
                    {an.body}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {state.events[0] && (
            <SpatialCard
              onClick={() => setActiveRoute('events')}
              disabledTilt={liteMode}
              tiltStrength={6.5}
              className="rounded-2xl p-5 space-y-2"
            >
              <div className="text-[11.5px] text-zinc-700 dark:text-zinc-300">
                Featured Event · {state.events[0].date}
              </div>
              <div className="font-display font-semibold text-[15.5px] text-zinc-950 dark:text-white">
                {state.events[0].title}
              </div>
              <div className="text-[12.5px] text-zinc-700 dark:text-zinc-300 tabular-nums">
                {state.events[0].venue} · {state.events[0].registered}/{state.events[0].capacity} registered
              </div>
            </SpatialCard>
          )}
        </div>
      </div>
    </div>
  );
}
