export function normalizeIp(rawIp: string | undefined | null): string {
  if (!rawIp) return 'unknown';
  let ip = rawIp.split(',')[0].trim();
  if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }
  if (ip === '::1') {
    return '127.0.0.1';
  }
  return ip.slice(0, 64);
}

const IPV4_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(\/(\d{1,2}))?$/;
const IPV6_REGEX = /^[0-9a-fA-F:]{2,45}(\/\d{1,3})?$/;

export function isValidIpRule(rawRule: string): boolean {
  const rule = rawRule.trim();
  if (!rule || rule.length > 64) return false;
  const v4Match = rule.match(IPV4_REGEX);
  if (v4Match) {
    const octets = [Number(v4Match[1]), Number(v4Match[2]), Number(v4Match[3]), Number(v4Match[4])];
    if (octets.some((o) => o < 0 || o > 255)) return false;
    if (v4Match[6] !== undefined) {
      const prefix = Number(v4Match[6]);
      if (prefix < 0 || prefix > 32) return false;
    }
    return true;
  }
  return IPV6_REGEX.test(rule);
}

function ipv4ToInt(ip: string): number | null {
  const match = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return null;
  const octets = [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4])];
  if (octets.some((o) => o < 0 || o > 255)) return null;
  return (((octets[0] << 24) >>> 0) + (octets[1] << 16) + (octets[2] << 8) + octets[3]) >>> 0;
}

export function isIpBlocked(clientIp: string, blockedRules: Iterable<string>): boolean {
  const ip = normalizeIp(clientIp);
  if (ip === 'unknown') return false;
  const clientInt = ipv4ToInt(ip);

  for (const rawRule of blockedRules) {
    const rule = normalizeIp(rawRule);
    if (rule === ip) return true;

    if (rule.includes('/') && clientInt !== null) {
      const [base, prefixStr] = rule.split('/');
      const baseInt = ipv4ToInt(base);
      const prefix = Number(prefixStr);
      if (baseInt !== null && Number.isInteger(prefix) && prefix >= 0 && prefix <= 32) {
        const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
        if ((clientInt & mask) === (baseInt & mask)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function detectDeviceType(userAgent: string | undefined | null): 'desktop' | 'mobile' {
  if (!userAgent) return 'desktop';
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(userAgent)
    ? 'mobile'
    : 'desktop';
}

export function sanitizePath(rawPath: string | undefined | null): string {
  if (!rawPath) return '/';
  const cleaned = rawPath.split('?')[0].split('#')[0].trim();
  if (!cleaned.startsWith('/')) return '/';
  return cleaned.slice(0, 160);
}

export function sanitizeReferrer(rawRef: string | undefined | null): string {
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

export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number
  ) {}

  allow(key: string, now = Date.now()): boolean {
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((ts) => ts > cutoff);
    if (recent.length >= this.maxRequests) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 5000) {
      for (const [k, vals] of this.hits.entries()) {
        const filtered = vals.filter((ts) => ts > cutoff);
        if (filtered.length === 0) this.hits.delete(k);
        else this.hits.set(k, filtered);
      }
    }
    return true;
  }

  remaining(key: string, now = Date.now()): number {
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((ts) => ts > cutoff);
    return Math.max(0, this.maxRequests - recent.length);
  }
}
