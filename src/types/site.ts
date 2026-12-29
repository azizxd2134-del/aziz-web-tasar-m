export interface ManagerContact {
  name: string;
  role: string;
  phone: string;
}

export interface SiteContent {
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroBadge: string;
  aboutTitle: string;
  aboutBody: string;
  visionText: string;
  companyFullName: string;
  email: string;
  secondaryEmail: string;
  address: string;
  workingHours: string;
  regionCoverage: string;
  statEquipmentCount: string;
  statStaffCount: string;
  statSafetyLabel: string;
  contacts: ManagerContact[];
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  title: string;
  shortDesc: string;
  detail: string;
  scope: string;
  imageUrl: string;
  order: number;
  updatedAt?: unknown;
}

export type MachineStatus = 'Aktif' | 'Sahada' | 'Bakımda';

export interface MachineItem {
  id: string;
  name: string;
  category: string;
  count: number;
  powerSpec: string;
  weightSpec: string;
  status: MachineStatus;
  description: string;
  imageUrl: string;
  order: number;
  updatedAt?: unknown;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  location: string;
  year: string;
  description: string;
  imageUrl: string;
  order: number;
  updatedAt?: unknown;
}

export type MessageStatus = 'Yeni' | 'Okundu' | 'Yanıtlandı';

export interface CustomerMessage {
  id: string;
  senderName: string;
  phone: string;
  email: string;
  serviceType: string;
  message: string;
  status: MessageStatus;
  ipAddress: string;
  deviceType: 'desktop' | 'mobile';
  createdAt?: unknown;
}

export interface BlockedIpItem {
  id: string;
  ip: string;
  reason: string;
  blockedBy: string;
  createdAt?: unknown;
}

export interface VisitorLogItem {
  id: string;
  ip: string;
  path: string;
  deviceType: 'desktop' | 'mobile';
  referrer: string;
  dateKey: string;
  createdAt?: unknown;
}

export interface ServerAnalyticsSnapshot {
  totalVisits: number;
  desktopVisits: number;
  mobileVisits: number;
  uniqueIpCount: number;
  blockedAttempts: number;
  dailySeries: Array<{ date: string; total: number; desktop: number; mobile: number }>;
  recentLogs: Array<{
    ip: string;
    path: string;
    deviceType: 'desktop' | 'mobile';
    referrer: string;
    timestamp: string;
  }>;
  topPaths: Array<{ path: string; count: number }>;
}
