import { z } from 'zod';

export const BLUEPRINT_LIMITS = {
  heroTitle: 120,
  heroSubtitle: 400,
  heroCtaText: 50,
  heroBadge: 80,
  aboutTitle: 120,
  aboutBody: 1500,
  visionText: 600,
  companyFullName: 200,
  email: 120,
  address: 300,
  serviceTitle: 100,
  serviceShortDesc: 240,
  serviceDetail: 1000,
  scope: 160,
  machineName: 100,
  machineCategory: 60,
  spec: 80,
  machineDesc: 400,
  galleryTitle: 120,
  location: 100,
  year: 10,
  galleryDesc: 500,
  imageUrl: 500,
  senderName: 100,
  phone: 30,
  messageBody: 2000,
  ip: 64,
  reason: 240,
} as const;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
export const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const PHONE_REGEX = /^[0-9+\s()-]{7,30}$/;

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > BLUEPRINT_LIMITS.imageUrl) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizePlainText(input: string, maxLength: number): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function toSafeDocId(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 120);
  return cleaned || `item_${Date.now()}`;
}

export function toPhoneHref(phone: string): string {
  const digits = phone.replace(/[^0-9+]/g, '');
  return `tel:${digits}`;
}

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const IPV4_RULE_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(\/(\d{1,2}))?$/;
const IPV6_RULE_REGEX = /^[0-9a-fA-F:]{2,45}(\/\d{1,3})?$/;

export function isValidIpRuleClient(rawRule: string): boolean {
  const rule = rawRule.trim();
  if (!rule || rule.length > BLUEPRINT_LIMITS.ip) return false;
  const v4Match = rule.match(IPV4_RULE_REGEX);
  if (v4Match) {
    const octets = [Number(v4Match[1]), Number(v4Match[2]), Number(v4Match[3]), Number(v4Match[4])];
    if (octets.some((o) => o < 0 || o > 255)) return false;
    if (v4Match[6] !== undefined) {
      const prefix = Number(v4Match[6]);
      if (prefix < 0 || prefix > 32) return false;
    }
    return true;
  }
  return IPV6_RULE_REGEX.test(rule);
}

export function sanitizeReferrerClient(rawRef: string | undefined | null): string {
  if (!rawRef) return 'Doğrudan';
  const trimmed = rawRef.trim();
  if (!trimmed) return 'Doğrudan';
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'Doğrudan';
    return url.hostname.slice(0, 240);
  } catch {
    return 'Doğrudan';
  }
}

export function toIsoTimestamp(value: unknown, fallbackDateKey?: string): string {
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  if (value && typeof value === 'object') {
    const maybeTs = value as { toDate?: () => Date; seconds?: number };
    if (typeof maybeTs.toDate === 'function') {
      const d = maybeTs.toDate();
      if (!Number.isNaN(d.getTime())) return d.toISOString();
    }
    if (typeof maybeTs.seconds === 'number') {
      return new Date(maybeTs.seconds * 1000).toISOString();
    }
  }
  if (fallbackDateKey && DATE_KEY_REGEX.test(fallbackDateKey)) {
    return `${fallbackDateKey}T12:00:00.000Z`;
  }
  return new Date().toISOString();
}

export function buildDailySeriesFromLogs(
  logs: Array<{ dateKey: string; deviceType: 'desktop' | 'mobile' }>,
  today = new Date()
): Array<{ date: string; total: number; desktop: number; mobile: number }> {
  const buckets = new Map<string, { desktop: number; mobile: number }>();
  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date(today);
    day.setDate(today.getDate() - i);
    buckets.set(getTodayDateKey(day), { desktop: 0, mobile: 0 });
  }
  for (const log of logs) {
    const bucket = buckets.get(log.dateKey);
    if (!bucket) continue;
    if (log.deviceType === 'mobile') bucket.mobile += 1;
    else bucket.desktop += 1;
  }
  return Array.from(buckets.entries()).map(([date, counts]) => ({
    date,
    total: counts.desktop + counts.mobile,
    desktop: counts.desktop,
    mobile: counts.mobile,
  }));
}

export const contactFormSchema = z.object({
  senderName: z
    .string()
    .trim()
    .min(2, 'Ad Soyad en az 2 karakter olmalıdır.')
    .max(BLUEPRINT_LIMITS.senderName, 'Ad Soyad çok uzun.'),
  phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Geçerli bir telefon numarası giriniz.'),
  email: z
    .string()
    .trim()
    .max(BLUEPRINT_LIMITS.email, 'E-posta adresi çok uzun.')
    .refine((v) => v === '' || EMAIL_REGEX.test(v), 'Geçerli bir e-posta adresi giriniz.'),
  serviceType: z.string().trim().max(100),
  message: z
    .string()
    .trim()
    .min(5, 'Mesajınız en az 5 karakter olmalıdır.')
    .max(BLUEPRINT_LIMITS.messageBody, 'Mesaj en fazla 2000 karakter olabilir.'),
  website: z.string().max(0).optional().default(''),
});

export const siteContentSchema = z.object({
  heroTitle: z.string().trim().min(2).max(BLUEPRINT_LIMITS.heroTitle),
  heroSubtitle: z.string().trim().min(5).max(BLUEPRINT_LIMITS.heroSubtitle),
  heroCtaText: z.string().trim().min(2).max(BLUEPRINT_LIMITS.heroCtaText),
  heroBadge: z.string().trim().max(BLUEPRINT_LIMITS.heroBadge),
  aboutTitle: z.string().trim().min(2).max(BLUEPRINT_LIMITS.aboutTitle),
  aboutBody: z.string().trim().min(10).max(BLUEPRINT_LIMITS.aboutBody),
  visionText: z.string().trim().max(BLUEPRINT_LIMITS.visionText),
  companyFullName: z.string().trim().min(3).max(BLUEPRINT_LIMITS.companyFullName),
  email: z.string().trim().regex(EMAIL_REGEX).max(BLUEPRINT_LIMITS.email),
  secondaryEmail: z.string().trim().max(BLUEPRINT_LIMITS.email),
  address: z.string().trim().max(BLUEPRINT_LIMITS.address),
  workingHours: z.string().trim().max(120),
  regionCoverage: z.string().trim().max(120),
  statEquipmentCount: z.string().trim().max(20),
  statStaffCount: z.string().trim().max(20),
  statSafetyLabel: z.string().trim().max(60),
  contacts: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(80),
        role: z.string().trim().min(2).max(80),
        phone: z.string().trim().regex(PHONE_REGEX),
      })
    )
    .min(1)
    .max(8),
});

export const serviceSchema = z.object({
  title: z.string().trim().min(2).max(BLUEPRINT_LIMITS.serviceTitle),
  shortDesc: z.string().trim().min(5).max(BLUEPRINT_LIMITS.serviceShortDesc),
  detail: z.string().trim().min(5).max(BLUEPRINT_LIMITS.serviceDetail),
  scope: z.string().trim().max(BLUEPRINT_LIMITS.scope),
  imageUrl: z.string().trim().refine(isSafeMediaUrl, 'Geçerli bir görsel bağlantısı giriniz.'),
  order: z.coerce.number().int().min(0).max(999),
});

export const machineSchema = z.object({
  name: z.string().trim().min(2).max(BLUEPRINT_LIMITS.machineName),
  category: z.string().trim().min(2).max(BLUEPRINT_LIMITS.machineCategory),
  count: z.coerce.number().int().min(1).max(999),
  powerSpec: z.string().trim().max(BLUEPRINT_LIMITS.spec),
  weightSpec: z.string().trim().max(BLUEPRINT_LIMITS.spec),
  status: z.enum(['Aktif', 'Sahada', 'Bakımda']),
  description: z.string().trim().max(BLUEPRINT_LIMITS.machineDesc),
  imageUrl: z.string().trim().refine(isSafeMediaUrl, 'Geçerli bir görsel bağlantısı giriniz.'),
  order: z.coerce.number().int().min(0).max(999),
});

export const gallerySchema = z.object({
  title: z.string().trim().min(2).max(BLUEPRINT_LIMITS.galleryTitle),
  category: z.string().trim().min(2).max(60),
  location: z.string().trim().max(BLUEPRINT_LIMITS.location),
  year: z.string().trim().max(BLUEPRINT_LIMITS.year),
  description: z.string().trim().max(BLUEPRINT_LIMITS.galleryDesc),
  imageUrl: z
    .string()
    .trim()
    .min(1, 'Görsel bağlantısı zorunludur.')
    .refine(isSafeMediaUrl, 'Geçerli bir görsel bağlantısı giriniz.'),
  order: z.coerce.number().int().min(0).max(999),
});
