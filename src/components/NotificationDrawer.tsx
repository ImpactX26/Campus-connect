import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCheck, X } from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';

export function NotificationDrawer() {
  const { state, notifOpen, setNotifOpen, markNotificationRead, markAllNotificationsRead } = useCampus();
  const unreadCount = state.notifications.filter((n) => !n.read).length;

  return (
    <AnimatePresence>
      {notifOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40"
            onClick={() => setNotifOpen(false)}
          />
          <motion.aside
            role="dialog"
            aria-label="Notifications"
            initial={{ scale: 0.28, y: -18, x: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, x: 0, opacity: 1 }}
            exit={{ scale: 0.42, y: -10, x: 14, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 370, damping: 20, mass: 0.68 }}
            style={{ transformOrigin: 'top right' }}
            className="fixed top-2 right-2 bottom-2 w-[calc(100vw-1rem)] max-w-[360px] z-50 rounded-[30px] spatial-rail bubble-feature-shell flex flex-col overflow-hidden"
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-300 dark:border-white/[0.08]">
              <div>
                <h2 className="font-display font-semibold text-[15px] text-zinc-950 dark:text-white">
                  Notifications
                </h2>
                <p className="text-[11.5px] text-zinc-700 dark:text-zinc-300 tabular-nums">
                  {unreadCount} unread
                </p>
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="px-2.5 py-1 rounded-full text-[12px] font-medium text-zinc-950 dark:text-white hover:bg-zinc-900/10 dark:hover:bg-white/15 inline-flex items-center gap-1 transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  aria-label="Close notifications"
                  className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-zinc-300 dark:divide-white/[0.06]">
              {state.notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className={`w-full text-left px-5 py-4 transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.06] ${
                    !n.read ? 'bg-zinc-100 dark:bg-white/[0.08]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11.5px] text-zinc-700 dark:text-zinc-300">
                    <span>{n.category} · {n.timestamp}</span>
                    {!n.read && <span className="text-zinc-950 dark:text-white font-semibold">New</span>}
                  </div>
                  <div className="mt-1 text-[13.5px] font-medium text-zinc-950 dark:text-white">
                    {n.title}
                  </div>
                  <p className="mt-1 text-[12.5px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    {n.body}
                  </p>
                </button>
              ))}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
