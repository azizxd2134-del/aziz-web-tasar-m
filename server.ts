import dotenv from 'dotenv';
dotenv.config();

import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { z } from 'zod';
import {
  detectDeviceType,
  isIpBlocked,
  isValidIpRule,
  normalizeIp,
  sanitizePath,
  sanitizeReferrer,
  SlidingWindowRateLimiter,
} from './server/security';
import { contactFormSchema, getTodayDateKey } from './src/utils/validation';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir =
  path.basename(__dirname) === 'dist-server'
    ? path.resolve(__dirname, '..')
    : __dirname;

const PORT = Number(process.env.PORT || 3000);
const isBundledServer =
  path.basename(__filename).endsWith('.mjs') || path.basename(__filename).endsWith('.js');
const isProduction = process.env.NODE_ENV === 'production' || isBundledServer;

// Load Firebase projectId from firebase-applet-config.json (verifyIdToken requires NO IAM)
let firebaseProjectId = process.env.FIREBASE_PROJECT_ID || '';
try {
  const cfgPath = path.resolve(rootDir, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { projectId?: string };
    if (parsed.projectId) firebaseProjectId = parsed.projectId;
  }
} catch {
  // Handled cleanly below
}

const DEFAULT_ADMIN_EMAIL = 'nameazizdir@gmail.com';
const configuredAdminEmail = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();

const adminApp =
  firebaseProjectId && firebaseProjectId !== 'remixed-project-id'
    ? getApps().length > 0
      ? getApp()
      : initializeApp({ projectId: firebaseProjectId })
    : null;

// Authoritative server-side runtime state synced with Firestore by authenticated admin
interface BlockedRuleRecord {
  ip: string;
  reason: string;
  blockedBy: string;
  createdAt: string;
}

interface AccessLogRecord {
  ip: string;
  path: string;
  deviceType: 'desktop' | 'mobile';
  referrer: string;
  dateKey: string;
  timestamp: string;
}

const blockedIpRules = new Map<string, BlockedRuleRecord>();
const accessLogs: AccessLogRecord[] = [];
const uniqueIps = new Set<string>();
const pathCounts = new Map<string, number>();
let blockedAttempts = 0;

// Rate limiters
const apiRateLimiter = new SlidingWindowRateLimiter(120, 60_000);
const contactRateLimiter = new SlidingWindowRateLimiter(5, 10 * 60_000);
const trackRateLimiter = new SlidingWindowRateLimiter(30, 60_000);

function getClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  const raw = Array.isArray(xff) ? xff[0] : xff || req.ip || req.socket.remoteAddress;
  return normalizeIp(raw);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderBlockedPage(clientIp: string): string {
  const safeIp = escapeHtml(clientIp);
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Erişim Engellendi — DEL HAFRİYAT</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0A0A0A; color: #FFFFFF; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 24px; }
    .card { max-width: 480px; width: 100%; background: #141414; border: 1px solid #2A2A2A; padding: 40px 32px; }
    .mark { display: inline-block; background: #FACC15; color: #0A0A0A; font-weight: 800; font-size: 12px; letter-spacing: 0.08em; padding: 4px 10px; margin-bottom: 20px; }
    h1 { margin: 0 0 12px; font-size: 28px; letter-spacing: -0.02em; }
    p { margin: 0 0 16px; color: #A3A3A3; line-height: 1.6; font-size: 15px; }
    .ip { font-family: monospace; color: #FACC15; background: #0A0A0A; border: 1px solid #262626; padding: 10px 14px; font-size: 13px; }
  </style>
</head>
<body>
  <main class="card">
    <div class="mark">HTTP 403 · GÜVENLİK</div>
    <h1>Erişiminiz Engellendi</h1>
    <p>IP adresiniz DEL HAFRİYAT güvenlik politikası kapsamında sunucu tarafından geçici veya kalıcı olarak engellenmiştir. Hatalı olduğunu düşünüyorsanız proje yönetimiyle iletişime geçiniz.</p>
    <div class="ip">Tespit edilen IP: ${safeIp}</div>
  </main>
</body>
</html>`;
}

interface AuthenticatedRequest extends Request {
  adminEmail?: string;
  adminUid?: string;
}

async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Yetkisiz erişim. Yönetici oturumu gerekli.' });
    return;
  }

  if (!adminApp) {
    res.status(503).json({ error: 'Kimlik doğrulama servisi yapılandırılmadı.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Geçersiz oturum anahtarı.' });
    return;
  }

  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    const isVerified = decoded.email_verified === true;

    if (!isVerified || !email || (email !== configuredAdminEmail && email !== DEFAULT_ADMIN_EMAIL)) {
      res.status(403).json({ error: 'Bu panele yalnızca yetkili site sahibi erişebilir.' });
      return;
    }

    req.adminEmail = email;
    req.adminUid = decoded.uid;
    next();
  } catch {
    res.status(401).json({ error: 'Oturum doğrulaması başarısız veya süresi dolmuş.' });
  }
}

function recordVisit(ip: string, reqPath: string, deviceType: 'desktop' | 'mobile', referrer: string) {
  const dateKey = getTodayDateKey();
  const entry: AccessLogRecord = {
    ip,
    path: reqPath,
    deviceType,
    referrer,
    dateKey,
    timestamp: new Date().toISOString(),
  };
  accessLogs.unshift(entry);
  if (accessLogs.length > 500) {
    accessLogs.pop();
  }
  uniqueIps.add(ip);
  pathCounts.set(reqPath, (pathCounts.get(reqPath) || 0) + 1);
  return entry;
}

function buildAnalyticsSnapshot() {
  let desktopVisits = 0;
  let mobileVisits = 0;
  const dailyMap = new Map<string, { date: string; total: number; desktop: number; mobile: number }>();

  // Prepare last 7 days skeleton
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = getTodayDateKey(d);
    dailyMap.set(key, { date: key, total: 0, desktop: 0, mobile: 0 });
  }

  for (const log of accessLogs) {
    if (log.deviceType === 'mobile') mobileVisits += 1;
    else desktopVisits += 1;

    const bucket = dailyMap.get(log.dateKey) || { date: log.dateKey, total: 0, desktop: 0, mobile: 0 };
    bucket.total += 1;
    if (log.deviceType === 'mobile') bucket.mobile += 1;
    else bucket.desktop += 1;
    dailyMap.set(log.dateKey, bucket);
  }

  const dailySeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  const topPaths = Array.from(pathCounts.entries())
    .map(([p, count]) => ({ path: p, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    totalVisits: accessLogs.length,
    desktopVisits,
    mobileVisits,
    uniqueIpCount: uniqueIps.size,
    blockedAttempts,
    dailySeries,
    recentLogs: accessLogs.slice(0, 30).map((l) => ({
      ip: l.ip,
      path: l.path,
      deviceType: l.deviceType,
      referrer: l.referrer,
      timestamp: l.timestamp,
    })),
    topPaths,
  };
}

const blockedIpSchema = z.object({
  ip: z
    .string()
    .trim()
    .refine(isValidIpRule, 'Geçerli bir IPv4, IPv6 veya CIDR adresi giriniz.'),
  reason: z.string().trim().max(240).optional().default('Yönetici tarafından engellendi'),
});

const syncBlockedSchema = z.object({
  rules: z
    .array(
      z.object({
        ip: z.string().trim().refine(isValidIpRule),
        reason: z.string().trim().max(240).optional().default(''),
        blockedBy: z.string().trim().max(120).optional().default(''),
        createdAt: z.string().optional(),
      })
    )
    .max(500),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Strict security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  app.use(express.json({ limit: '256kb' }));

  // Authoritative server-side IP blocking middleware
  app.use((req, res, next) => {
    // Never block health check or admin unblock routes authenticated with bearer token
    if (req.path === '/api/health') {
      next();
      return;
    }

    const clientIp = getClientIp(req);
    const hasBearer = req.headers.authorization?.startsWith('Bearer ');
    if (
      !hasBearer &&
      req.path !== '/admin' &&
      !req.path.startsWith('/api/admin/') &&
      isIpBlocked(clientIp, blockedIpRules.keys())
    ) {
      blockedAttempts += 1;
      if (req.path.startsWith('/api/')) {
        res.status(403).json({
          error: 'IP adresiniz güvenlik nedeniyle engellenmiştir.',
          ip: clientIp,
        });
        return;
      }
      res.status(403).type('html').send(renderBlockedPage(clientIp));
      return;
    }

    next();
  });

  // General API rate limit
  app.use('/api/', (req, res, next) => {
    if (req.path === '/health') {
      next();
      return;
    }
    const clientIp = getClientIp(req);
    if (!apiRateLimiter.allow(clientIp)) {
      res.status(429).json({ error: 'Çok fazla istek gönderildi. Lütfen biraz bekleyin.' });
      return;
    }
    next();
  });

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'del-hafriyat-server',
      blockedCount: blockedIpRules.size,
      timestamp: new Date().toISOString(),
    });
  });

  // Public visitor tracking endpoint (returns normalized metadata for Firestore audit log)
  app.post('/api/analytics/track', (req, res) => {
    const clientIp = getClientIp(req);
    if (!trackRateLimiter.allow(clientIp)) {
      res.status(429).json({ error: 'Hız sınırı aşıldı.' });
      return;
    }

    const rawPath = typeof req.body?.path === 'string' ? req.body.path : '/';
    const rawRef = typeof req.body?.referrer === 'string' ? req.body.referrer : '';
    const clientViewport = req.body?.deviceType === 'mobile' ? 'mobile' : null;
    const reqPath = sanitizePath(rawPath);
    const referrer = sanitizeReferrer(rawRef);
    const deviceType = clientViewport ?? detectDeviceType(req.headers['user-agent']);

    const entry = recordVisit(clientIp, reqPath, deviceType, referrer);
    res.json({
      ok: true,
      ip: entry.ip,
      path: entry.path,
      deviceType: entry.deviceType,
      referrer: entry.referrer,
      dateKey: entry.dateKey,
    });
  });

  // Public contact form server-side validation & rate limiting
  app.post('/api/contact/validate', (req, res) => {
    const clientIp = getClientIp(req);
    if (isIpBlocked(clientIp, blockedIpRules.keys())) {
      blockedAttempts += 1;
      res.status(403).json({ error: 'IP adresiniz engellendiği için mesaj gönderilemedi.' });
      return;
    }

    if (!contactRateLimiter.allow(clientIp)) {
      res.status(429).json({
        error: 'Çok sık mesaj gönderildi. Lütfen 10 dakika sonra tekrar deneyiniz.',
      });
      return;
    }

    const parsed = contactFormSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      res.status(400).json({
        error: firstIssue?.message || 'Form bilgilerini kontrol ediniz.',
      });
      return;
    }

    // Honeypot triggered
    if (parsed.data.website && parsed.data.website.length > 0) {
      res.status(400).json({ error: 'Spam koruması tarafından reddedildi.' });
      return;
    }

    const deviceType =
      req.body?.deviceType === 'mobile' ? 'mobile' : detectDeviceType(req.headers['user-agent']);

    res.json({
      ok: true,
      ipAddress: clientIp,
      deviceType,
      sanitized: {
        senderName: parsed.data.senderName,
        phone: parsed.data.phone,
        email: parsed.data.email,
        serviceType: parsed.data.serviceType || 'Genel Teklif Talebi',
        message: parsed.data.message,
      },
    });
  });

  // Admin-only endpoints (verified Firebase ID token)
  app.get('/api/admin/status', requireAdmin, (req: AuthenticatedRequest, res) => {
    res.json({
      ok: true,
      email: req.adminEmail,
      clientIp: getClientIp(req),
      blockedCount: blockedIpRules.size,
      totalVisits: accessLogs.length,
    });
  });

  app.get('/api/admin/analytics', requireAdmin, (_req, res) => {
    res.json(buildAnalyticsSnapshot());
  });

  app.get('/api/admin/blocked-ips', requireAdmin, (_req, res) => {
    res.json({
      rules: Array.from(blockedIpRules.values()),
    });
  });

  app.post('/api/admin/blocked-ips', requireAdmin, (req: AuthenticatedRequest, res) => {
    const parsed = blockedIpSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Geçersiz IP kuralı.' });
      return;
    }

    const ip = normalizeIp(parsed.data.ip);
    const clientIp = getClientIp(req);
    if (ip === clientIp) {
      res.status(400).json({ error: 'Kendi aktif IP adresinizi engelleyemezsiniz.' });
      return;
    }

    const record: BlockedRuleRecord = {
      ip,
      reason: parsed.data.reason || 'Yönetici tarafından engellendi',
      blockedBy: req.adminEmail || DEFAULT_ADMIN_EMAIL,
      createdAt: new Date().toISOString(),
    };
    blockedIpRules.set(ip, record);
    res.status(201).json({ ok: true, rule: record });
  });

  app.delete('/api/admin/blocked-ips', requireAdmin, (req, res) => {
    const rawIp =
      typeof req.query.ip === 'string'
        ? req.query.ip
        : typeof req.body?.ip === 'string'
          ? req.body.ip
          : '';
    if (!rawIp) {
      res.status(400).json({ error: 'Silinecek IP adresi belirtilmedi.' });
      return;
    }
    const targetIp = normalizeIp(rawIp);
    blockedIpRules.delete(targetIp);
    res.json({ ok: true, removed: targetIp });
  });

  app.delete('/api/admin/blocked-ips/:ip', requireAdmin, (req, res) => {
    const targetIp = normalizeIp(decodeURIComponent(req.params.ip || ''));
    blockedIpRules.delete(targetIp);
    res.json({ ok: true, removed: targetIp });
  });

  app.post('/api/admin/blocked-ips/sync', requireAdmin, (req: AuthenticatedRequest, res) => {
    const parsed = syncBlockedSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Geçersiz senkronizasyon verisi.' });
      return;
    }

    blockedIpRules.clear();
    for (const r of parsed.data.rules) {
      const normalized = normalizeIp(r.ip);
      blockedIpRules.set(normalized, {
        ip: normalized,
        reason: r.reason || 'Engelli IP',
        blockedBy: r.blockedBy || req.adminEmail || DEFAULT_ADMIN_EMAIL,
        createdAt: r.createdAt || new Date().toISOString(),
      });
    }

    res.json({ ok: true, activeRules: blockedIpRules.size });
  });

  // Return 404 for unknown API paths
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API uç noktası bulunamadı.' });
  });

  // Vite middleware in dev, static dist in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(rootDir, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '1h',
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DEL HAFRİYAT server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
