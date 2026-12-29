export type UserRole = 'visitor' | 'student' | 'faculty' | 'staff' | 'admin';

export type NavRoute =
  | 'overview'
  | 'explorer'
  | 'library'
  | 'lost-found'
  | 'marketplace'
  | 'bookings'
  | 'maintenance'
  | 'equipment'
  | 'services'
  | 'timetable'
  | 'announcements'
  | 'events'
  | 'transport'
  | 'emergency'
  | 'admin'
  | 'settings';

export type BuildingCategory =
  | 'academic'
  | 'library'
  | 'lab'
  | 'admin'
  | 'auditorium'
  | 'dining'
  | 'parking'
  | 'emergency'
  | 'entrance';

export interface FloorInfo {
  id: string;
  level: number;
  label: string;
  inCharge: string;
}

export interface RoomInfo {
  id: string;
  buildingId: string;
  floor: number;
  code: string;
  name: string;
  type:
    | 'classroom'
    | 'lab'
    | 'study'
    | 'discussion'
    | 'seminar'
    | 'office'
    | 'washroom'
    | 'stairs'
    | 'elevator'
    | 'entrance'
    | 'exit'
    | 'emergency';
  capacity: number;
  bookable: boolean;
  amenities: string[];
  x: number; // 0..100 indoor SVG coordinate
  y: number; // 0..100 indoor SVG coordinate
}

export interface NavigationNode {
  id: string;
  buildingId: string;
  floor: number;
  label: string;
  kind: 'room' | 'corridor' | 'stairs' | 'elevator' | 'entrance';
  roomId?: string;
  x: number;
  y: number;
}

export interface NavigationEdge {
  from: string;
  to: string;
  distanceMeters: number;
  type: 'corridor' | 'stairs' | 'elevator';
  accessible: boolean;
}

export interface Building {
  id: string;
  code: string;
  name: string;
  shortName: string;
  category: BuildingCategory;
  description: string;
  hours: string;
  inCharge: string;
  departments: string[];
  facilities: string[];
  imageUrl?: string;
  floors: FloorInfo[];
  // 2D SVG map placement (0..1000 x 0..640 canvas)
  mapX: number;
  mapY: number;
  mapW: number;
  mapH: number;
  // 3D placement & architectural scale
  pos3d: [number, number]; // x, z on campus plane
  size3d: [number, number, number]; // w, h, d
  roofStyle: 'flat' | 'stepped' | 'slanted' | 'dome' | 'cantilever';
  accentColor: string;
  active: boolean;
}

export interface CampusService {
  id: string;
  name: string;
  buildingId: string;
  floor: number;
  roomCode: string;
  hours: string;
  contact: string;
  officer: string;
  requiredDocuments: string[];
  category: 'academic' | 'finance' | 'support' | 'admissions' | 'career';
  queueServing?: number;
  queueTotal?: number;
  avgWaitMins?: number;
}

export interface AcademicResource {
  id: string;
  title: string;
  type: 'notes' | 'paper' | 'manual' | 'textbook' | 'slides' | 'assignment';
  department: string;
  semester: string;
  subject: string;
  year: string;
  author: string;
  size: string;
  downloads: number;
  bookmarked: boolean;
  summary: string;
}

export interface LostFoundItem {
  id: string;
  kind: 'lost' | 'found';
  title: string;
  category: string;
  location: string;
  date: string;
  description: string;
  status: 'Reported' | 'Under review' | 'Claim submitted' | 'Verified' | 'Returned' | 'Closed';
  reporterRole: string;
  contactDesk: string;
}

export interface MarketplaceListing {
  id: string;
  title: string;
  category: string;
  department: string;
  price: number;
  condition: 'Like New' | 'Good' | 'Fair';
  sellerName: string;
  description: string;
  imageUrl?: string;
  saved: boolean;
  sold: boolean;
  postedAt: string;
}

export interface RoomBooking {
  id: string;
  roomId: string;
  roomName: string;
  buildingName: string;
  date: string; // YYYY-MM-DD
  startHour: number; // 8..20
  endHour: number; // 9..21
  purpose: string;
  requestedBy: string;
  role: UserRole;
  status: 'Confirmed' | 'Pending' | 'Cancelled' | 'Rejected';
  createdAt: string;
}

export interface MaintenanceRequest {
  id: string;
  title: string;
  category: 'Electrical' | 'Water' | 'Equipment' | 'Furniture' | 'Cleaning' | 'Internet' | 'Lab';
  location: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Submitted' | 'Assigned' | 'In progress' | 'Resolved' | 'Closed';
  assignedTo: string;
  description: string;
  reportedAt: string;
  notes: string[];
}

export interface EquipmentItem {
  id: string;
  name: string;
  category: string;
  location: string;
  totalQty: number;
  availableQty: number;
  condition: 'Excellent' | 'Good' | 'Service Due';
}

export interface EquipmentLoan {
  id: string;
  equipmentId: string;
  equipmentName: string;
  borrower: string;
  issuedDate: string;
  dueDate: string;
  status: 'Requested' | 'Issued' | 'Returned';
}

export interface TimetableSlot {
  id: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  start: string;
  end: string;
  subject: string;
  code: string;
  faculty: string;
  roomCode: string;
  buildingId: string;
  department: string;
  type: 'Lecture' | 'Lab' | 'Seminar';
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: 'Campus' | 'Department' | 'Emergency' | 'Event' | 'Academic';
  author: string;
  date: string;
  read: boolean;
  pinned?: boolean;
}

export interface CampusEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  buildingId: string;
  organizer: string;
  category: 'Hackathon' | 'Workshop' | 'Talk' | 'Cultural' | 'Sports';
  capacity: number;
  registered: number;
  userRegistered: boolean;
  description: string;
}

export interface TransportRoute {
  id: string;
  name: string;
  code: string;
  stops: string[];
  firstBus: string;
  lastBus: string;
  frequencyMins: number;
  contact: string;
}

export interface ParkingZone {
  id: string;
  name: string;
  category: 'Student' | 'Faculty' | 'Visitor' | 'EV Charging';
  capacity: number;
  buildingId: string;
  statusNote: string;
}

export interface FeedbackEntry {
  id: string;
  category: 'Academic' | 'Infrastructure' | 'Faculty' | 'Canteen' | 'Facilities' | 'General';
  rating: number;
  message: string;
  date: string;
}

export interface Appointment {
  id: string;
  visitorName: string;
  department: string;
  serviceName: string;
  date: string;
  slot: string;
  purpose: string;
  status: 'Confirmed' | 'Pending';
  ticketCode: string;
}

export interface EmergencyResource {
  id: string;
  name: string;
  kind: 'Medical' | 'Security' | 'Fire Exit' | 'Assembly Point' | 'AED / First Aid';
  buildingId: string;
  location: string;
  contact: string;
}

export interface IncidentReport {
  id: string;
  category: 'Medical' | 'Safety Hazard' | 'Security' | 'Fire / Electrical';
  location: string;
  description: string;
  priority: 'High' | 'Critical';
  status: 'Logged' | 'Reviewing' | 'Resolved';
  reportedAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  category: 'Bookings' | 'Announcements' | 'Events' | 'Maintenance' | 'Safety' | 'Services';
  timestamp: string;
  read: boolean;
}

export interface CampusProfile {
  name: string;
  tagline: string;
  shortCode: string;
  address: string;
  hours: string;
  contact: string;
  website: string;
  isDemo: boolean;
  lat?: number;
  lng?: number;
  appleMapsUrl?: string;
}

export interface UserSession {
  userId?: string;
  usn?: string;
  departmentId?: string;
  programmeId?: string;
  semesterId?: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  title: string;
  authenticated: boolean;
}

export interface CampusState {
  profile: CampusProfile;
  buildings: Building[];
  rooms: RoomInfo[];
  navigationNodes: NavigationNode[];
  navigationEdges: NavigationEdge[];
  services: CampusService[];
  resources: AcademicResource[];
  lostFound: LostFoundItem[];
  marketplace: MarketplaceListing[];
  bookings: RoomBooking[];
  maintenance: MaintenanceRequest[];
  equipment: EquipmentItem[];
  equipmentLoans: EquipmentLoan[];
  timetable: TimetableSlot[];
  announcements: Announcement[];
  events: CampusEvent[];
  transport: TransportRoute[];
  parking: ParkingZone[];
  feedback: FeedbackEntry[];
  appointments: Appointment[];
  emergencyResources: EmergencyResource[];
  incidents: IncidentReport[];
  notifications: AppNotification[];
  qrCheckpointNodeId: string | null;
}

export interface RouteResult {
  nodeIds: string[];
  nodes: NavigationNode[];
  totalDistanceMeters: number;
  estimatedMinutes: number;
  usedElevator: boolean;
  steps: string[];
}
