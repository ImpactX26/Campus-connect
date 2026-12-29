import React, { Suspense, lazy } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { CampusProvider, useCampus } from './contexts/CampusContext';
import { AppShell } from './components/AppShell';
import { OverviewPage } from './pages/OverviewPage';
import { BubbleInteractionLayer } from './components/spatial/BubbleInteractionLayer';
import { CursorMotionLayer } from './components/spatial/CursorMotionLayer';

// Lazy-loaded overlays (downloaded only when opened)
const SearchOverlay = lazy(() =>
  import('./components/SearchOverlay').then((m) => ({ default: m.SearchOverlay }))
);
const AIAssistantPanel = lazy(() =>
  import('./components/AIAssistantPanel').then((m) => ({ default: m.AIAssistantPanel }))
);
const NotificationDrawer = lazy(() =>
  import('./components/NotificationDrawer').then((m) => ({ default: m.NotificationDrawer }))
);
const AuthOverlay = lazy(() =>
  import('./components/AuthOverlay').then((m) => ({ default: m.AuthOverlay }))
);
const SpatialBackdrop = lazy(() =>
  import('./components/spatial/SpatialBackdrop').then((m) => ({ default: m.SpatialBackdrop }))
);

// Route-split pages (keeps initial JS bundle lean on mobile & college laptops)
const CampusExplorerPage = lazy(() =>
  import('./pages/CampusExplorerPage').then((m) => ({ default: m.CampusExplorerPage }))
);
const BookingsPage = lazy(() =>
  import('./pages/BookingsPage').then((m) => ({ default: m.BookingsPage }))
);
const LibraryPage = lazy(() =>
  import('./pages/LibraryPage').then((m) => ({ default: m.LibraryPage }))
);
const ServicesPage = lazy(() =>
  import('./pages/ServicesPage').then((m) => ({ default: m.ServicesPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AnnouncementsPage = lazy(() =>
  import('./pages/CampusLifePages').then((m) => ({ default: m.AnnouncementsPage }))
);
const EmergencyPage = lazy(() =>
  import('./pages/CampusLifePages').then((m) => ({ default: m.EmergencyPage }))
);
const EquipmentPage = lazy(() =>
  import('./pages/CampusLifePages').then((m) => ({ default: m.EquipmentPage }))
);
const EventsPage = lazy(() =>
  import('./pages/CampusLifePages').then((m) => ({ default: m.EventsPage }))
);
const LostFoundPage = lazy(() =>
  import('./pages/CampusLifePages').then((m) => ({ default: m.LostFoundPage }))
);
const MarketplacePage = lazy(() =>
  import('./pages/CampusLifePages').then((m) => ({ default: m.MarketplacePage }))
);
const MaintenancePage = lazy(() =>
  import('./pages/CampusLifePages').then((m) => ({ default: m.MaintenancePage }))
);
const TimetablePage = lazy(() =>
  import('./pages/CampusLifePages').then((m) => ({ default: m.TimetablePage }))
);
const TransportPage = lazy(() =>
  import('./pages/CampusLifePages').then((m) => ({ default: m.TransportPage }))
);

function RouteSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading view">
      <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-white/[0.06]" />
      <div className="h-44 w-full rounded-2xl bg-slate-200/70 dark:bg-white/[0.04]" />
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="h-24 rounded-xl bg-slate-200/70 dark:bg-white/[0.04]" />
        <div className="h-24 rounded-xl bg-slate-200/70 dark:bg-white/[0.04]" />
        <div className="h-24 rounded-xl bg-slate-200/70 dark:bg-white/[0.04]" />
      </div>
    </div>
  );
}

function CampusRouter() {
  const { activeRoute, theme, toasts, searchOpen, aiOpen, notifOpen, authModalOpen, liteMode } = useCampus();

  const renderPage = () => {
    switch (activeRoute) {
      case 'overview':
        return <OverviewPage />;
      case 'explorer':
        return <CampusExplorerPage />;
      case 'bookings':
        return <BookingsPage />;
      case 'library':
        return <LibraryPage />;
      case 'services':
        return <ServicesPage />;
      case 'lost-found':
        return <LostFoundPage />;
      case 'marketplace':
        return <MarketplacePage />;
      case 'maintenance':
        return <MaintenancePage />;
      case 'equipment':
        return <EquipmentPage />;
      case 'timetable':
        return <TimetablePage />;
      case 'announcements':
        return <AnnouncementsPage />;
      case 'events':
        return <EventsPage />;
      case 'transport':
        return <TransportPage />;
      case 'emergency':
        return <EmergencyPage />;
      case 'admin':
        return <AdminPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <CursorMotionLayer theme={theme} liteMode={liteMode} />
      <BubbleInteractionLayer theme={theme} liteMode={liteMode} />
      {/* Ambient 3D Spatial World running behind the entire application */}
      <Suspense fallback={null}>
        <SpatialBackdrop
          activeRoute={activeRoute}
          theme={theme}
          liteMode={liteMode}
          suspended={activeRoute === 'explorer'}
        />
      </Suspense>

      <AppShell>
        <Suspense fallback={<RouteSkeleton />}>{renderPage()}</Suspense>
      </AppShell>

      <Suspense fallback={null}>
        {searchOpen && <SearchOverlay />}
        {aiOpen && <AIAssistantPanel />}
        {notifOpen && <NotificationDrawer />}
        {authModalOpen && <AuthOverlay />}
      </Suspense>

      {/* Elevated 3D Toast Stack */}
      <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 24, scale: 0.48 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.65 }}
              transition={{ type: 'spring', stiffness: 420, damping: 20, mass: 0.65 }}
              className="px-5 py-2.5 rounded-full spatial-hero-slab bubble-feature-shell text-white text-[13px] font-medium whitespace-nowrap"
            >
              {toast.title}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <CampusProvider>
      <CampusRouter />
    </CampusProvider>
  );
}
