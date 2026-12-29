import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  Home,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Search,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Sun,
  Bus,
  Wrench,
  X,
  LogOut,
  SearchCheck,
} from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';
import { NavRoute, UserRole } from '../types/campus';
import { BrandEmblem3D } from './spatial/SpatialPrimitives';

interface NavItem {
  id: NavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'core' | 'services' | 'campus' | 'admin';
  roles?: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'core' },
  { id: 'explorer', label: 'Campus Explorer', icon: Compass, group: 'core' },
  { id: 'bookings', label: 'Bookings', icon: CalendarClock, group: 'core', roles: ['student', 'faculty', 'staff', 'admin'] },
  { id: 'timetable', label: 'Timetable', icon: Calendar, group: 'core', roles: ['student', 'faculty', 'admin'] },

  { id: 'library', label: 'Academic Library', icon: BookOpen, group: 'services', roles: ['student', 'faculty', 'admin'] },
  { id: 'services', label: 'Student Services', icon: FileText, group: 'services' },
  { id: 'lost-found', label: 'Lost & Found', icon: SearchCheck, group: 'services' },
  { id: 'marketplace', label: 'Marketplace', icon: ShoppingBag, group: 'services', roles: ['student', 'faculty', 'admin'] },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench, group: 'services', roles: ['student', 'faculty', 'staff', 'admin'] },
  { id: 'equipment', label: 'Equipment', icon: Package, group: 'services', roles: ['student', 'faculty', 'staff', 'admin'] },

  { id: 'announcements', label: 'Announcements', icon: Megaphone, group: 'campus' },
  { id: 'events', label: 'Events', icon: Sparkles, group: 'campus' },
  { id: 'transport', label: 'Transport & Parking', icon: Bus, group: 'campus' },
  { id: 'emergency', label: 'Safety & Emergency', icon: ShieldAlert, group: 'campus' },

  { id: 'admin', label: 'Admin Portal', icon: Building2, group: 'admin', roles: ['admin'] },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'admin' },
];

const GROUP_LABELS: Record<NavItem['group'], string> = {
  core: 'Workspace',
  services: 'Campus Services',
  campus: 'Campus Life',
  admin: 'Configuration',
};

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  faculty: 'Faculty',
  staff: 'Staff',
  admin: 'Admin',
  visitor: 'Visitor',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    session,
    theme,
    liteMode,
    activeRoute,
    setActiveRoute,
    setSearchOpen,
    setAiOpen,
    aiOpen,
    setNotifOpen,
    toggleTheme,
    switchRole,
    signOutToGate,
  } = useCampus();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(session.role));
  const unreadNotifs = state.notifications.filter((n) => !n.read).length;
  const activeItem = NAV_ITEMS.find((n) => n.id === activeRoute);

  const handleNav = (route: NavRoute) => {
    setActiveRoute(route);
    setMobileMenuOpen(false);
  };

  const renderNavGroups = (isCompact = false) => {
    const groups: NavItem['group'][] = ['core', 'services', 'campus', 'admin'];
    return (
      <div className="space-y-5">
        {groups.map((group) => {
          const items = visibleItems.filter((i) => i.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group}>
              {!isCompact && (
                <div className="px-3 mb-1.5 text-[10.5px] font-semibold tracking-[0.08em] uppercase text-zinc-700 dark:text-zinc-300">
                  {GROUP_LABELS[group]}
                </div>
              )}
              <nav className="space-y-0.5" aria-label={GROUP_LABELS[group]}>
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      title={isCompact ? item.label : undefined}
                      className={`group relative w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                        active
                          ? 'text-white dark:text-zinc-950'
                          : 'text-zinc-800 dark:text-zinc-200 hover:text-black dark:hover:text-white hover:bg-zinc-900/[0.07] dark:hover:bg-white/[0.08] hover:translate-x-[2px]'
                      } ${isCompact ? 'justify-center px-0' : ''}`}
                    >
                      {active && (
                        <motion.span
                          layoutId="sidebar-active-indicator"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl spatial-btn-primary"
                        />
                      )}
                      <Icon
                        className={`relative z-10 w-[17px] h-[17px] shrink-0 transition-transform duration-150 ${
                          active
                            ? 'text-white dark:text-zinc-950'
                            : 'text-zinc-700 dark:text-zinc-300 group-hover:text-black dark:group-hover:text-white group-hover:scale-110'
                        }`}
                      />
                      {!isCompact && <span className="relative z-10 truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </nav>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="relative z-10 min-h-screen flex overflow-x-clip text-zinc-950 dark:text-white transition-colors duration-200">
      {/* Desktop Floating 3D Spatial Sidebar Rail */}
      <aside
        className={`hidden lg:flex flex-col sticky top-3 h-[calc(100vh-24px)] ml-3 my-3 shrink-0 rounded-2xl spatial-rail transition-[width] duration-250 ease-out z-30 ${
          collapsed ? 'w-[74px]' : 'w-[254px]'
        }`}
      >
        {/* Brand */}
        <div
          className={`h-16 flex items-center border-b border-zinc-300 dark:border-white/[0.08] ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNav('overview')}
            className="flex items-center gap-2.5 min-w-0 whitespace-nowrap group"
          >
            <span className="transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
              <BrandEmblem3D size={34} />
            </span>
            {!collapsed && (
              <span className="font-display font-bold text-[15.5px] tracking-tight text-zinc-950 dark:text-white truncate">
                CampusConnect
              </span>
            )}
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-slate-700 dark:hover:text-white hover:bg-zinc-900/[0.08] dark:hover:bg-white/[0.06] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto py-4 px-3">
          {renderNavGroups(collapsed)}
        </div>

        {/* Bottom Expand / Account Trigger */}
        <div className="p-3 border-t border-zinc-300 dark:border-white/[0.08] space-y-2">
          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="w-full py-2 flex items-center justify-center rounded-xl text-zinc-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white hover:bg-zinc-900/[0.08] dark:hover:bg-white/[0.06] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
          <div className={`flex items-center gap-2.5 p-1.5 rounded-xl ${collapsed ? 'justify-center' : ''}`}>
            <button
              type="button"
              onClick={() => handleNav('settings')}
              className="w-8 h-8 rounded-full spatial-icon-3d text-zinc-950 dark:text-white flex items-center justify-center text-xs font-semibold shrink-0"
              aria-label="Profile and settings"
            >
              {session.name
                .split(' ')
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </button>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium truncate text-zinc-950 dark:text-white">{session.name}</div>
                <div className="text-[11.5px] text-zinc-700 dark:text-zinc-300 truncate">
                  {ROLE_LABELS[session.role]} · Demo Mode
                </div>
              </div>
            )}
            {!collapsed && (
              <button
                type="button"
                onClick={signOutToGate}
                aria-label="Switch account or sign in"
                className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-slate-800 dark:hover:text-white hover:bg-zinc-900/[0.08] dark:hover:bg-white/[0.06] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Floating 3D Command Top Bar */}
        <div className="sticky top-0 lg:top-3 z-20 px-2 pt-2 lg:px-6 lg:pt-0">
          <header className="h-14 lg:h-[60px] px-3.5 lg:px-5 rounded-2xl spatial-rail flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-1 rounded-xl text-zinc-800 dark:text-zinc-200 hover:bg-zinc-900/[0.08] dark:hover:bg-white/[0.06]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 min-w-0 text-[13.5px]">
                <span className="hidden sm:inline text-zinc-700 dark:text-zinc-300 whitespace-nowrap shrink-0">
                  {state.profile.shortCode} · Bengaluru
                </span>
                <span className="hidden sm:inline text-zinc-200 dark:text-slate-700" aria-hidden="true">/</span>
                <h1 className="font-display font-semibold text-[15px] text-zinc-950 dark:text-white truncate">
                  {activeItem?.label || 'Overview'}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Global Search Trigger */}
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex items-center gap-2.5 h-9 px-3 rounded-xl border border-zinc-300 dark:border-white/[0.1] bg-white/70 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.08] text-zinc-700 dark:text-zinc-300 text-[13px] transition-colors whitespace-nowrap shrink-0"
                aria-label="Search campus"
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">Search campus…</span>
                <kbd className="hidden md:inline font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-white/[0.08] border border-zinc-300 dark:border-white/[0.08] text-zinc-600 dark:text-zinc-300">
                  ⌘K
                </kbd>
              </button>

              {/* Role Switcher Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setRoleDropdownOpen((v) => !v)}
                  className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-xl border border-zinc-300 dark:border-white/[0.1] bg-white/70 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.08] text-[12.5px] font-medium text-zinc-900 dark:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
                  aria-expanded={roleDropdownOpen}
                  aria-label="Switch user role"
                >
                  <span>{ROLE_LABELS[session.role]}</span>
                </button>
                <AnimatePresence>
                  {roleDropdownOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setRoleDropdownOpen(false)} />
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.78 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.84 }}
                        transition={{ type: 'spring', stiffness: 460, damping: 24, mass: 0.6 }}
                        style={{ transformOrigin: 'top right' }}
                        className="absolute right-0 mt-2 w-44 rounded-3xl spatial-slab z-40 py-2"
                      >
                        <div className="px-3 py-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                          Preview role experience
                        </div>
                        {(['student', 'faculty', 'staff', 'admin', 'visitor'] as UserRole[]).map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => {
                              switchRole(role);
                              setRoleDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3 py-1.5 text-[13px] transition-colors flex items-center justify-between ${
                              session.role === role
                                ? 'text-zinc-950 dark:text-white font-medium bg-zinc-900/10 dark:bg-white/15'
                                : 'text-zinc-900 dark:text-zinc-100 hover:bg-zinc-900/[0.07] dark:hover:bg-white/[0.05]'
                            }`}
                          >
                            <span>{ROLE_LABELS[role]}</span>
                            {session.role === role && <span className="text-[11px]">Active</span>}
                          </button>
                        ))}
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-zinc-700 dark:text-zinc-300 dark:text-zinc-200 hover:text-slate-900 dark:hover:text-white hover:bg-zinc-900/[0.08] dark:hover:bg-white/[0.06] transition-colors shrink-0"
              >
                {theme === 'dark' ? <Sun className="w-[17px] h-[17px]" /> : <Moon className="w-[17px] h-[17px]" />}
              </button>

              {/* Notifications */}
              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label="Open notifications"
                className="relative w-9 h-9 rounded-xl flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:text-black dark:hover:text-white hover:bg-zinc-900/[0.08] dark:hover:bg-white/[0.08] transition-colors shrink-0"
              >
                <Bell className="w-[17px] h-[17px]" />
                {unreadNotifs > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[15px] h-[15px] px-0.5 rounded-full bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-[9.5px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                    {unreadNotifs}
                  </span>
                )}
              </button>

              {/* AI Assistant Tactile 3D Action */}
              <button
                type="button"
                onClick={() => setAiOpen(!aiOpen)}
                className="h-9 px-3.5 rounded-xl spatial-btn-primary text-[13px] font-medium flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ask AI</span>
              </button>
            </div>
          </header>
        </div>

        {/* 3D Spatial Route Stage with Seamless Perspective Transitions */}
        <main className="spatial-stage flex-1 min-w-0 w-full max-w-[1380px] mx-auto px-3 lg:px-6 py-5 lg:py-7 pb-24 lg:pb-12 overflow-x-clip">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRoute}
              initial={{ opacity: 0, scale: 0.78, y: 26, borderRadius: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0, borderRadius: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 21, mass: 0.68 }}
              style={{
                transformOrigin: 'var(--bubble-origin-x, 18%) var(--bubble-origin-y, 28%)',
              }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Floating 3D Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40 lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: -240, scale: 0.68, opacity: 0 }}
              animate={{ x: 0, scale: 1, opacity: 1 }}
              exit={{ x: -220, scale: 0.76, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 21, mass: 0.7 }}
              style={{ transformOrigin: 'left center' }}
              className="fixed top-2 left-2 bottom-2 w-[274px] rounded-[30px] spatial-rail bubble-feature-shell z-50 flex flex-col lg:hidden overflow-hidden"
            >
              <div className="h-16 px-4 flex items-center justify-between border-b border-zinc-300 dark:border-white/[0.08]">
                <div className="flex items-center gap-2.5">
                  <BrandEmblem3D size={30} />
                  <span className="font-display font-bold text-[15.5px] text-zinc-950 dark:text-white">
                    CampusConnect
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3">{renderNavGroups(false)}</div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Mobile Floating 3D Bottom Dock */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-2 left-2 right-2 h-15 z-30 rounded-2xl spatial-rail grid grid-cols-5 overflow-hidden"
      >
        {(
          [
            { id: 'overview', label: 'Home', icon: Home },
            { id: 'explorer', label: 'Map', icon: Compass },
            { id: 'bookings', label: 'Book', icon: CalendarClock },
            { id: 'library', label: 'Library', icon: BookOpen },
          ] as Array<{ id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeRoute === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNav(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                active ? 'text-zinc-950 dark:text-white' : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300"
        >
          <Menu className="w-[18px] h-[18px]" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
