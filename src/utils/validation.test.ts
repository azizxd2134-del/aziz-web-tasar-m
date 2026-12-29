import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailySeriesFromLogs,
  contactFormSchema,
  isSafeMediaUrl,
  isValidIpRuleClient,
  sanitizePlainText,
  sanitizeReferrerClient,
  toIsoTimestamp,
  toPhoneHref,
  toSafeDocId,
} from './validation';
import {
  detectDeviceType,
  isIpBlocked,
  isValidIpRule,
  normalizeIp,
  sanitizePath,
  SlidingWindowRateLimiter,
} from '../../server/security';

test('normalizeIp strips IPv4-mapped prefix and extracts first proxy hop', () => {
  assert.equal(normalizeIp('::ffff:192.168.1.50'), '192.168.1.50');
  assert.equal(normalizeIp('203.0.113.10, 10.0.0.1'), '203.0.113.10');
  assert.equal(normalizeIp('::1'), '127.0.0.1');
});

test('isValidIpRule validates IPv4, CIDR, and rejects invalid addresses', () => {
  assert.equal(isValidIpRule('185.44.12.9'), true);
  assert.equal(isValidIpRule('10.20.30.0/24'), true);
  assert.equal(isValidIpRule('999.10.20.30'), false);
  assert.equal(isValidIpRule('10.0.0.1/99'), false);
  assert.equal(isValidIpRule('not-an-ip'), false);
});

test('isIpBlocked matches exact IPs and CIDR subnets', () => {
  const rules = ['185.44.12.9', '192.168.50.0/24'];
  assert.equal(isIpBlocked('185.44.12.9', rules), true);
  assert.equal(isIpBlocked('192.168.50.144', rules), true);
  assert.equal(isIpBlocked('192.168.51.10', rules), false);
  assert.equal(isIpBlocked('::ffff:185.44.12.9', rules), true);
});

test('SlidingWindowRateLimiter enforces limit and recovers after window', () => {
  const limiter = new SlidingWindowRateLimiter(2, 1000);
  assert.equal(limiter.allow('ip-a', 100), true);
  assert.equal(limiter.allow('ip-a', 200), true);
  assert.equal(limiter.allow('ip-a', 300), false);
  assert.equal(limiter.allow('ip-a', 1201), true);
});

test('isSafeMediaUrl permits https/http/relative paths and blocks javascript/data schemes', () => {
  assert.equal(isSafeMediaUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeMediaUrl('https://delharifyat.com/foto.jpg'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>'), false);
  assert.equal(isSafeMediaUrl('//evil.example/x.png'), false);
});

test('contactFormSchema accepts valid Turkish inquiry and blocks honeypot spam', () => {
  const valid = contactFormSchema.safeParse({
    senderName: 'Mehmet Yılmaz',
    phone: '0532 446 69 21',
    email: 'mehmet@ornek.com',
    serviceType: 'Büyük Ölçekli Temel Kazısı',
    message: 'Şantiye temel kazısı için teklif talep ediyoruz.',
    website: '',
  });
  assert.equal(valid.success, true);

  const spam = contactFormSchema.safeParse({
    senderName: 'Bot',
    phone: '0532 111 22 33',
    email: '',
    serviceType: 'Genel',
    message: 'Spam link here',
    website: 'http://spam.example',
  });
  assert.equal(spam.success, false);
});

test('helper utilities sanitize ids, text, paths, and phone links', () => {
  assert.equal(toSafeDocId('185.44.12.9/24'), '185_44_12_9_24');
  assert.equal(toPhoneHref('0532 446 69 21'), 'tel:05324466921');
  assert.equal(sanitizePath('/admin?tab=ips#top'), '/admin');
  assert.equal(detectDeviceType('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)'), 'mobile');
  assert.equal(detectDeviceType('Mozilla/5.0 (X11; Linux x86_64)'), 'desktop');
  assert.equal(sanitizePlainText('  DEL HAFRİYAT \u0007 ', 20), 'DEL HAFRİYAT');
});

test('static-host helpers validate IP rules, referrers, timestamps, and 7-day chart series', () => {
  assert.equal(isValidIpRuleClient('185.44.12.9'), true);
  assert.equal(isValidIpRuleClient('10.0.0.0/24'), true);
  assert.equal(isValidIpRuleClient('999.0.0.1'), false);
  assert.equal(sanitizeReferrerClient('https://www.google.com/search?q=del'), 'www.google.com');
  assert.equal(sanitizeReferrerClient('javascript:alert(1)'), 'Doğrudan');
  assert.equal(sanitizeReferrerClient(''), 'Doğrudan');

  assert.equal(
    toIsoTimestamp({ toDate: () => new Date('2026-12-20T10:00:00.000Z') }),
    '2026-12-20T10:00:00.000Z'
  );
  assert.equal(toIsoTimestamp(null, '2026-12-25'), '2026-12-25T12:00:00.000Z');

  const series = buildDailySeriesFromLogs(
    [
      { dateKey: '2026-12-29', deviceType: 'desktop' },
      { dateKey: '2026-12-29', deviceType: 'mobile' },
      { dateKey: '2026-12-27', deviceType: 'mobile' },
    ],
    new Date('2026-12-29T12:00:00.000Z')
  );
  assert.equal(series.length, 7);
  assert.deepEqual(series[6], { date: '2026-12-29', total: 2, desktop: 1, mobile: 1 });
  assert.deepEqual(series[4], { date: '2026-12-27', total: 1, desktop: 0, mobile: 1 });
});
