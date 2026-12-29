import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  AcademicResource,
  Announcement,
  Appointment,
  Building,
  CampusState,
  FeedbackEntry,
  IncidentReport,
  LostFoundItem,
  MaintenanceRequest,
  MarketplaceListing,
  NavRoute,
  RoomBooking,
  UserRole,
  UserSession,
} from '../types/campus';
import { INITIAL_CAMPUS_STATE, ROLE_PROFILES } from '../data/demoCampus';
import { INITIAL_ACADEMIC_LIBRARY } from '../data/academicLibrarySeed';
import { AcademicLibraryState } from '../types/academicLibrary';
import { ensureEightSemesters } from '../lib/academicLibrary';
import { checkBookingConflict } from '../lib/booking';
import { detectDeviceCapabilities, DeviceCapabilityProfile } from '../lib/perf';

const STORAGE_KEY = 'campusconnect_dsatm_state_v3';
const LIBRARY_KEY = 'campusconnect_dsatm_library_v1';
const THEME_KEY = 'campusconnect_theme_v1';
const PERF_KEY = 'campusconnect_perf_v1';

export interface AiMetrics {
  localHits: number;
  cacheHits: number;
  geminiCalls: number;
}

interface ToastMessage {
  id: string;
  title: string;
  tone: 'success' | 'info' | 'error';
}

interface CampusContextValue {
  state: CampusState;
  session: UserSession;
  theme: 'dark' | 'light';
  activeRoute: NavRoute;
  selectedBuildingId: string | null;
  searchOpen: boolean;
  aiOpen: boolean;
  notifOpen: boolean;
  authModalOpen: boolean;
  liteMode: boolean;
  deviceProfile: DeviceCapabilityProfile;
  aiMetrics: AiMetrics;
  toasts: ToastMessage[];
  setActiveRoute: (route: NavRoute, buildingId?: string | null) => void;
  setSelectedBuildingId: (id: string | null) => void;
  setSearchOpen: (open: boolean) => void;
  setAiOpen: (open: boolean) => void;
  setNotifOpen: (open: boolean) => void;
  setAuthModalOpen: (open: boolean) => void;
  toggleTheme: () => void;
  toggleLiteMode: () => void;
  recordAiMetric: (kind: keyof AiMetrics) => void;
  resetAiMetrics: () => void;
  academicLibrary: AcademicLibraryState;
  setAcademicLibrary: React.Dispatch<React.SetStateAction<AcademicLibraryState>>;
  resetAcademicLibrary: () => void;
  switchRole: (
    role: UserRole,
    customUser?: {
      name?: string;
      email?: string;
      usn?: string;
      userId?: string;
      department?: string;
      departmentId?: string;
      programmeId?: string;
      semesterId?: string;
    }
  ) => void;
  signOutToGate: () => void;
  pushToast: (title: string, tone?: 'success' | 'info' | 'error') => void;
  // Mutations
  addBooking: (input: Omit<RoomBooking, 'id' | 'status' | 'createdAt' | 'requestedBy' | 'role'>) => { ok: boolean; error?: string };
  updateBookingStatus: (id: string, status: RoomBooking['status']) => void;
  toggleResourceBookmark: (id: string) => void;
  addResource: (input: Omit<AcademicResource, 'id' | 'downloads' | 'bookmarked'>) => void;
  addLostFound: (input: Omit<LostFoundItem, 'id' | 'status' | 'reporterRole'>) => void;
  updateLostFoundStatus: (id: string, status: LostFoundItem['status']) => void;
  addListing: (input: Omit<MarketplaceListing, 'id' | 'saved' | 'sold' | 'postedAt' | 'sellerName'>) => void;
  toggleSaveListing: (id: string) => void;
  markListingSold: (id: string) => void;
  addMaintenance: (input: Omit<MaintenanceRequest, 'id' | 'status' | 'assignedTo' | 'reportedAt' | 'notes'>) => void;
  updateMaintenanceStatus: (id: string, status: MaintenanceRequest['status'], assignee?: string) => void;
  requestEquipmentLoan: (equipmentId: string) => void;
  returnEquipmentLoan: (loanId: string) => void;
  toggleEventRegistration: (eventId: string) => void;
  markAnnouncementRead: (id: string) => void;
  addAnnouncement: (input: Omit<Announcement, 'id' | 'date' | 'read'>) => void;
  addFeedback: (input: Omit<FeedbackEntry, 'id' | 'date'>) => void;
  addAppointment: (input: Omit<Appointment, 'id' | 'status' | 'ticketCode'>) => Appointment;
  advanceServiceQueue: (serviceId: string) => void;
  submitIncident: (input: Omit<IncidentReport, 'id' | 'status' | 'reportedAt'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  setQrCheckpoint: (nodeId: string) => void;
  addBuilding: (input: { name: string; code: string; category: Building['category']; hours: string; description: string }) => void;
  updateCampusProfile: (updates: Partial<CampusState['profile']>) => void;
  resetDemoData: () => void;
}

const CampusContext = createContext<CampusContextValue | null>(null);

function loadState(): CampusState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_CAMPUS_STATE;
    const parsed = JSON.parse(raw) as CampusState;
    if (!parsed?.buildings?.length) return INITIAL_CAMPUS_STATE;
    return parsed;
  } catch {
    return INITIAL_CAMPUS_STATE;
  }
}

function loadAcademicLibrary(): AcademicLibraryState {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (!raw) return ensureEightSemesters(INITIAL_ACADEMIC_LIBRARY);
    const parsed = JSON.parse(raw) as AcademicLibraryState;
    if (!parsed?.departments?.length || !parsed?.categories?.length) {
      return ensureEightSemesters(INITIAL_ACADEMIC_LIBRARY);
    }
    return ensureEightSemesters(parsed);
  } catch {
    return ensureEightSemesters(INITIAL_ACADEMIC_LIBRARY);
  }
}

export function CampusProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CampusState>(() => loadState());
  const [academicLibrary, setAcademicLibrary] = useState<AcademicLibraryState>(() => loadAcademicLibrary());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [session, setSession] = useState<UserSession>(() => ({
    ...ROLE_PROFILES.student,
    userId: '1DT22IS042',
    usn: '1DT22IS042',
    department: 'Information Science & Engineering',
    departmentId: 'dept-ise',
    programmeId: 'prog-ise-be',
    semesterId: 'sem-ise-5',
    role: 'student',
    authenticated: true,
  }));

  const [activeRoute, setActiveRouteState] = useState<NavRoute>('overview');
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [deviceProfile] = useState<DeviceCapabilityProfile>(() => detectDeviceCapabilities());
  const [liteMode, setLiteMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(PERF_KEY);
      if (saved === 'lite') return true;
      if (saved === 'standard') return false;
    } catch {
      // ignore
    }
    return detectDeviceCapabilities().shouldDefaultLite;
  });
  const [aiMetrics, setAiMetrics] = useState<AiMetrics>({
    localHits: 0,
    cacheHits: 0,
    geminiCalls: 0,
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist demo state locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Persist normalized academic library state locally
  useEffect(() => {
    try {
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(academicLibrary));
    } catch {
      // ignore storage quota errors
    }
  }, [academicLibrary]);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Global Cmd/Ctrl + K search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const pushToast = useCallback((title: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const setActiveRoute = useCallback((route: NavRoute, buildingId?: string | null) => {
    setActiveRouteState(route);
    if (buildingId !== undefined) {
      setSelectedBuildingId(buildingId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleLiteMode = useCallback(() => {
    setLiteMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(PERF_KEY, next ? 'lite' : 'standard');
      } catch {
        // ignore
      }
      pushToast(next ? 'Lite Mode enabled (reduced motion & 3D load)' : 'Standard Mode enabled', 'info');
      return next;
    });
  }, [pushToast]);

  const recordAiMetric = useCallback((kind: keyof AiMetrics) => {
    setAiMetrics((prev) => ({ ...prev, [kind]: prev[kind] + 1 }));
  }, []);

  const resetAiMetrics = useCallback(() => {
    setAiMetrics({ localHits: 0, cacheHits: 0, geminiCalls: 0 });
  }, []);

  const resetAcademicLibrary = useCallback(() => {
    setAcademicLibrary(INITIAL_ACADEMIC_LIBRARY);
    try {
      localStorage.removeItem(LIBRARY_KEY);
    } catch {
      // ignore
    }
    pushToast('Academic library structure reset to default DSATM seed', 'info');
  }, [pushToast]);

  const switchRole = useCallback(
    (
      role: UserRole,
      customUser?: {
        name?: string;
        email?: string;
        usn?: string;
        userId?: string;
        department?: string;
        departmentId?: string;
        programmeId?: string;
        semesterId?: string;
      }
    ) => {
      const base = ROLE_PROFILES[role];
      const defaultMeta =
        role === 'student'
          ? {
              userId: '1DT22IS042',
              usn: '1DT22IS042',
              department: 'Information Science & Engineering',
              departmentId: 'dept-ise',
              programmeId: 'prog-ise-be',
              semesterId: 'sem-ise-5',
            }
          : role === 'faculty'
            ? {
                userId: 'fac-kavitha',
                department: 'Information Science & Engineering',
                departmentId: 'dept-ise',
              }
            : {
                userId: `${role}-dsatm`,
                department: base.department,
              };

      setSession({
        role,
        userId: customUser?.userId || defaultMeta.userId,
        usn: customUser?.usn || (role === 'student' ? defaultMeta.usn : undefined),
        departmentId: customUser?.departmentId || defaultMeta.departmentId,
        programmeId: customUser?.programmeId || (role === 'student' ? defaultMeta.programmeId : undefined),
        semesterId: customUser?.semesterId || (role === 'student' ? defaultMeta.semesterId : undefined),
        name: customUser?.name?.trim() || base.name,
        email: customUser?.email?.trim() || base.email,
        department: customUser?.department || defaultMeta.department,
        title: base.title,
        authenticated: true,
      });
      setAuthModalOpen(false);
      if (role === 'admin') {
        setActiveRouteState('overview');
      }
      const tag = customUser?.usn ? ` (${customUser.usn})` : '';
      pushToast(`Switched view to ${role.charAt(0).toUpperCase() + role.slice(1)}${tag}`, 'info');
    },
    [pushToast]
  );

  const signOutToGate = useCallback(() => {
    setAuthModalOpen(true);
  }, []);

  const addBooking = useCallback(
    (input: Omit<RoomBooking, 'id' | 'status' | 'createdAt' | 'requestedBy' | 'role'>) => {
      const check = checkBookingConflict(state.bookings, {
        roomId: input.roomId,
        date: input.date,
        startHour: input.startHour,
        endHour: input.endHour,
      });
      if (check.hasConflict) {
        return {
          ok: false,
          error: check.conflictingBooking
            ? `Conflict with existing ${check.conflictingBooking.status.toLowerCase()} booking (${check.conflictingBooking.startHour}:00–${check.conflictingBooking.endHour}:00).`
            : 'End time must be after start time.',
        };
      }
      const newBooking: RoomBooking = {
        ...input,
        id: `bk-${Date.now()}`,
        requestedBy: session.name,
        role: session.role,
        status: session.role === 'faculty' || session.role === 'admin' ? 'Confirmed' : 'Pending',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({
        ...prev,
        bookings: [newBooking, ...prev.bookings],
        notifications: [
          {
            id: `nt-${Date.now()}`,
            title: newBooking.status === 'Confirmed' ? 'Room Booking Confirmed' : 'Booking Request Submitted',
            body: `${input.roomName} on ${input.date} (${input.startHour}:00–${input.endHour}:00).`,
            category: 'Bookings',
            timestamp: 'Just now',
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      pushToast(`${input.roomName} ${newBooking.status.toLowerCase()}!`);
      return { ok: true };
    },
    [state.bookings, session.name, session.role, pushToast]
  );

  const updateBookingStatus = useCallback(
    (id: string, status: RoomBooking['status']) => {
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => (b.id === id ? { ...b, status } : b)),
      }));
      pushToast(`Booking marked ${status.toLowerCase()}`, 'info');
    },
    [pushToast]
  );

  const toggleResourceBookmark = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) => (r.id === id ? { ...r, bookmarked: !r.bookmarked } : r)),
    }));
  }, []);

  const addResource = useCallback(
    (input: Omit<AcademicResource, 'id' | 'downloads' | 'bookmarked'>) => {
      const item: AcademicResource = {
        ...input,
        id: `res-${Date.now()}`,
        downloads: 1,
        bookmarked: true,
      };
      setState((prev) => ({ ...prev, resources: [item, ...prev.resources] }));
      pushToast('Resource added to Academic Library');
    },
    [pushToast]
  );

  const addLostFound = useCallback(
    (input: Omit<LostFoundItem, 'id' | 'status' | 'reporterRole'>) => {
      const item: LostFoundItem = {
        ...input,
        id: `lf-${Date.now()}`,
        status: 'Reported',
        reporterRole: session.role,
      };
      setState((prev) => ({ ...prev, lostFound: [item, ...prev.lostFound] }));
      pushToast(`${input.kind === 'lost' ? 'Lost' : 'Found'} item report logged`);
    },
    [session.role, pushToast]
  );

  const updateLostFoundStatus = useCallback(
    (id: string, status: LostFoundItem['status']) => {
      setState((prev) => ({
        ...prev,
        lostFound: prev.lostFound.map((item) => (item.id === id ? { ...item, status } : item)),
      }));
      pushToast(`Item status updated to ${status}`, 'info');
    },
    [pushToast]
  );

  const addListing = useCallback(
    (input: Omit<MarketplaceListing, 'id' | 'saved' | 'sold' | 'postedAt' | 'sellerName'>) => {
      const item: MarketplaceListing = {
        ...input,
        id: `mp-${Date.now()}`,
        sellerName: session.name,
        saved: false,
        sold: false,
        postedAt: 'Just now',
      };
      setState((prev) => ({ ...prev, marketplace: [item, ...prev.marketplace] }));
      pushToast('Listing published to Marketplace');
    },
    [session.name, pushToast]
  );

  const toggleSaveListing = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      marketplace: prev.marketplace.map((m) => (m.id === id ? { ...m, saved: !m.saved } : m)),
    }));
  }, []);

  const markListingSold = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        marketplace: prev.marketplace.map((m) => (m.id === id ? { ...m, sold: true } : m)),
      }));
      pushToast('Listing marked as sold', 'info');
    },
    [pushToast]
  );

  const addMaintenance = useCallback(
    (input: Omit<MaintenanceRequest, 'id' | 'status' | 'assignedTo' | 'reportedAt' | 'notes'>) => {
      const req: MaintenanceRequest = {
        ...input,
        id: `mt-${Date.now()}`,
        status: 'Submitted',
        assignedTo: 'Unassigned',
        reportedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        notes: [],
      };
      setState((prev) => ({
        ...prev,
        maintenance: [req, ...prev.maintenance],
        notifications: [
          {
            id: `nt-${Date.now()}`,
            title: 'Maintenance Ticket Created',
            body: `${input.title} at ${input.location}.`,
            category: 'Maintenance',
            timestamp: 'Just now',
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      pushToast('Maintenance ticket submitted');
    },
    [pushToast]
  );

  const updateMaintenanceStatus = useCallback(
    (id: string, status: MaintenanceRequest['status'], assignee?: string) => {
      setState((prev) => ({
        ...prev,
        maintenance: prev.maintenance.map((m) =>
          m.id === id ? { ...m, status, assignedTo: assignee ?? m.assignedTo } : m
        ),
      }));
      pushToast(`Ticket updated to ${status}`, 'info');
    },
    [pushToast]
  );

  const requestEquipmentLoan = useCallback(
    (equipmentId: string) => {
      setState((prev) => {
        const eq = prev.equipment.find((e) => e.id === equipmentId);
        if (!eq || eq.availableQty <= 0) return prev;
        const due = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
        return {
          ...prev,
          equipment: prev.equipment.map((e) =>
            e.id === equipmentId ? { ...e, availableQty: e.availableQty - 1 } : e
          ),
          equipmentLoans: [
            {
              id: `ln-${Date.now()}`,
              equipmentId,
              equipmentName: eq.name,
              borrower: session.name,
              issuedDate: new Date().toISOString().slice(0, 10),
              dueDate: due,
              status: 'Issued',
            },
            ...prev.equipmentLoans,
          ],
        };
      });
      pushToast('Equipment loan recorded (7-day return window)');
    },
    [session.name, pushToast]
  );

  const returnEquipmentLoan = useCallback(
    (loanId: string) => {
      setState((prev) => {
        const loan = prev.equipmentLoans.find((l) => l.id === loanId);
        if (!loan || loan.status === 'Returned') return prev;
        return {
          ...prev,
          equipmentLoans: prev.equipmentLoans.map((l) =>
            l.id === loanId ? { ...l, status: 'Returned' } : l
          ),
          equipment: prev.equipment.map((e) =>
            e.id === loan.equipmentId ? { ...e, availableQty: Math.min(e.totalQty, e.availableQty + 1) } : e
          ),
        };
      });
      pushToast('Equipment return confirmed', 'info');
    },
    [pushToast]
  );

  const toggleEventRegistration = useCallback(
    (eventId: string) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((ev) => {
          if (ev.id !== eventId) return ev;
          const nextReg = !ev.userRegistered;
          return {
            ...ev,
            userRegistered: nextReg,
            registered: nextReg ? Math.min(ev.capacity, ev.registered + 1) : Math.max(0, ev.registered - 1),
          };
        }),
      }));
      pushToast('Event registration updated');
    },
    [pushToast]
  );

  const markAnnouncementRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => (a.id === id ? { ...a, read: true } : a)),
    }));
  }, []);

  const addAnnouncement = useCallback(
    (input: Omit<Announcement, 'id' | 'date' | 'read'>) => {
      const item: Announcement = {
        ...input,
        id: `an-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        read: false,
      };
      setState((prev) => ({
        ...prev,
        announcements: [item, ...prev.announcements],
        notifications: [
          {
            id: `nt-${Date.now()}`,
            title: input.title,
            body: input.body.slice(0, 90),
            category: input.category === 'Emergency' ? 'Safety' : 'Announcements',
            timestamp: 'Just now',
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      pushToast('Announcement published');
    },
    [pushToast]
  );

  const addFeedback = useCallback(
    (input: Omit<FeedbackEntry, 'id' | 'date'>) => {
      const item: FeedbackEntry = {
        ...input,
        id: `fb-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({ ...prev, feedback: [item, ...prev.feedback] }));
      pushToast('Anonymous feedback recorded');
    },
    [pushToast]
  );

  const addAppointment = useCallback(
    (input: Omit<Appointment, 'id' | 'status' | 'ticketCode'>) => {
      const num = Math.floor(100 + Math.random() * 899);
      const item: Appointment = {
        ...input,
        id: `ap-${Date.now()}`,
        status: 'Confirmed',
        ticketCode: `${input.department.slice(0, 3).toUpperCase()}-${num}`,
      };
      setState((prev) => ({
        ...prev,
        appointments: [item, ...prev.appointments],
        services: prev.services.map((s) =>
          s.name === input.serviceName && s.queueTotal !== undefined
            ? { ...s, queueTotal: s.queueTotal + 1 }
            : s
        ),
      }));
      pushToast(`Appointment confirmed · Ticket ${item.ticketCode}`);
      return item;
    },
    [pushToast]
  );

  const advanceServiceQueue = useCallback((serviceId: string) => {
    setState((prev) => ({
      ...prev,
      services: prev.services.map((s) => {
        if (s.id !== serviceId || s.queueServing === undefined || s.queueTotal === undefined) return s;
        return { ...s, queueServing: Math.min(s.queueTotal, s.queueServing + 1) };
      }),
    }));
  }, []);

  const submitIncident = useCallback(
    (input: Omit<IncidentReport, 'id' | 'status' | 'reportedAt'>) => {
      const item: IncidentReport = {
        ...input,
        id: `inc-${Date.now()}`,
        status: 'Logged',
        reportedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };
      setState((prev) => ({
        ...prev,
        incidents: [item, ...prev.incidents],
        notifications: [
          {
            id: `nt-${Date.now()}`,
            title: `Safety Incident Logged: ${input.category}`,
            body: `${input.location} (Demo log only — external dispatch not connected).`,
            category: 'Safety',
            timestamp: 'Just now',
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      pushToast('Incident logged in demo safety console', 'info');
    },
    [pushToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    pushToast('All notifications marked read', 'info');
  }, [pushToast]);

  const setQrCheckpoint = useCallback(
    (nodeId: string) => {
      setState((prev) => ({ ...prev, qrCheckpointNodeId: nodeId }));
      const label = state.navigationNodes.find((n) => n.id === nodeId)?.label || nodeId;
      pushToast(`Indoor location updated via QR checkpoint: ${label}`, 'info');
    },
    [state.navigationNodes, pushToast]
  );

  const addBuilding = useCallback(
    (input: { name: string; code: string; category: Building['category']; hours: string; description: string }) => {
      const id = `${input.code.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString().slice(-3)}`;
      const count = state.buildings.length;
      const newBuilding: Building = {
        id,
        code: input.code.toUpperCase(),
        name: input.name,
        shortName: input.name.split(' ').slice(0, 2).join(' '),
        category: input.category,
        description: input.description || 'Configured campus facility.',
        hours: input.hours || '08:00 – 18:00',
        inCharge: session.name,
        departments: ['General'],
        facilities: ['Configured via Admin Wizard'],
        floors: [{ id: `${id}-f1`, level: 1, label: 'Ground Floor', inCharge: session.name }],
        mapX: 340 + ((count * 73) % 420),
        mapY: 280 + ((count * 47) % 120),
        mapW: 120,
        mapH: 80,
        pos3d: [-12 + ((count * 9) % 34), 2 + ((count * 5) % 16)],
        size3d: [9, 5.5, 7],
        roofStyle: 'flat',
        accentColor: '#18181B',
        active: true,
      };
      setState((prev) => ({ ...prev, buildings: [...prev.buildings, newBuilding] }));
      pushToast(`Building "${input.name}" added to 2D & 3D maps`);
    },
    [state.buildings.length, session.name, pushToast]
  );

  const updateCampusProfile = useCallback(
    (updates: Partial<CampusState['profile']>) => {
      setState((prev) => ({ ...prev, profile: { ...prev.profile, ...updates } }));
      pushToast('Campus profile saved');
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    setState(INITIAL_CAMPUS_STATE);
    localStorage.removeItem(STORAGE_KEY);
    pushToast('Demo campus restored to initial state', 'info');
  }, [pushToast]);

  return (
    <CampusContext.Provider
      value={{
        state,
        session,
        theme,
        activeRoute,
        selectedBuildingId,
        searchOpen,
        aiOpen,
        notifOpen,
        authModalOpen,
        liteMode,
        deviceProfile,
        aiMetrics,
        toasts,
        setActiveRoute,
        setSelectedBuildingId,
        setSearchOpen,
        setAiOpen,
        setNotifOpen,
        setAuthModalOpen,
        toggleTheme,
        toggleLiteMode,
        recordAiMetric,
        resetAiMetrics,
        academicLibrary,
        setAcademicLibrary,
        resetAcademicLibrary,
        switchRole,
        signOutToGate,
        pushToast,
        addBooking,
        updateBookingStatus,
        toggleResourceBookmark,
        addResource,
        addLostFound,
        updateLostFoundStatus,
        addListing,
        toggleSaveListing,
        markListingSold,
        addMaintenance,
        updateMaintenanceStatus,
        requestEquipmentLoan,
        returnEquipmentLoan,
        toggleEventRegistration,
        markAnnouncementRead,
        addAnnouncement,
        addFeedback,
        addAppointment,
        advanceServiceQueue,
        submitIncident,
        markNotificationRead,
        markAllNotificationsRead,
        setQrCheckpoint,
        addBuilding,
        updateCampusProfile,
        resetDemoData,
      }}
    >
      {children}
    </CampusContext.Provider>
  );
}

export function useCampus() {
  const ctx = useContext(CampusContext);
  if (!ctx) throw new Error('useCampus must be used inside CampusProvider');
  return ctx;
}
