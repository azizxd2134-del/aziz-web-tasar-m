import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Ban,
  BarChart3,
  Database,
  FileText,
  Image as ImageIcon,
  Layers,
  LogOut,
  Mail,
  Phone,
  Plus,
  Shield,
  Trash2,
  Truck,
  Check,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import {
  adminApiFetch,
  ApiUnavailableError,
  db,
  handleFirestoreError,
  OperationType,
} from '../../lib/firebase';
import type {
  BlockedIpItem,
  CustomerMessage,
  GalleryItem,
  MachineItem,
  MachineStatus,
  MessageStatus,
  ServerAnalyticsSnapshot,
  ServiceItem,
  SiteContent,
  VisitorLogItem,
} from '../../types/site';
import {
  buildDailySeriesFromLogs,
  gallerySchema,
  isValidIpRuleClient,
  machineSchema,
  sanitizePlainText,
  serviceSchema,
  siteContentSchema,
  toIsoTimestamp,
  toSafeDocId,
} from '../../utils/validation';
import { SafeImage } from '../SafeImage';
import { VisitorChart } from './VisitorChart';

type AdminSection =
  | 'content'
  | 'services'
  | 'machines'
  | 'gallery'
  | 'contacts'
  | 'messages'
  | 'analytics'
  | 'security';

interface AdminDashboardProps {
  onBackHome: () => void;
}

const NAV_ITEMS: Array<{ id: AdminSection; label: string; icon: typeof FileText }> = [
  { id: 'content', label: 'Ana Sayfa Yazıları', icon: FileText },
  { id: 'services', label: 'Hizmetler', icon: Layers },
  { id: 'machines', label: 'Makine Parkuru', icon: Truck },
  { id: 'gallery', label: 'Fotoğraf Galerisi', icon: ImageIcon },
  { id: 'contacts', label: 'İletişim Bilgileri', icon: Phone },
  { id: 'messages', label: 'Müşteri Mesajları', icon: Mail },
  { id: 'analytics', label: 'Ziyaretçi İstatistikleri', icon: BarChart3 },
  { id: 'security', label: 'IP Engelleme', icon: Shield },
];

export function AdminDashboard({ onBackHome }: AdminDashboardProps) {
  const { user, signOutAdmin } = useAuth();
  const {
    content,
    services,
    machines,
    gallery,
    hasFirestoreSeed,
    saveSiteContent,
    saveService,
    removeService,
    saveMachine,
    removeMachine,
    saveGalleryItem,
    removeGalleryItem,
    seedDefaultDatabase,
    syncBlockedIpsToServer,
  } = useSiteData();

  const [section, setSection] = useState<AdminSection>('content');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Content & Contacts form state
  const [contentForm, setContentForm] = useState<Omit<SiteContent, 'updatedAt'>>({
    ...content,
    contacts: content.contacts.map((c) => ({ ...c })),
  });

  useEffect(() => {
    setContentForm({
      ...content,
      contacts: content.contacts.map((c) => ({ ...c })),
    });
  }, [content]);

  // Services form
  const [svcDraft, setSvcDraft] = useState<Omit<ServiceItem, 'updatedAt'>>({
    id: '',
    title: '',
    shortDesc: '',
    detail: '',
    scope: '',
    imageUrl: '',
    order: 1,
  });

  // Machines form
  const [mchDraft, setMchDraft] = useState<Omit<MachineItem, 'updatedAt'>>({
    id: '',
    name: '',
    category: 'Ekskavatör',
    count: 1,
    powerSpec: '',
    weightSpec: '',
    status: 'Aktif',
    description: '',
    imageUrl: '',
    order: 1,
  });

  // Gallery form
  const [galDraft, setGalDraft] = useState<Omit<GalleryItem, 'updatedAt'>>({
    id: '',
    title: '',
    category: 'Temel Kazısı',
    location: '',
    year: String(new Date().getFullYear()),
    description: '',
    imageUrl: '',
    order: 1,
  });

  // Messages, Visitors, Analytics, Blocked IPs
  const [messages, setMessages] = useState<CustomerMessage[]>([]);
  const [blockedIps, setBlockedIps] = useState<BlockedIpItem[]>([]);
  const [visitorLogs, setVisitorLogs] = useState<VisitorLogItem[]>([]);
  const [serverAnalytics, setServerAnalytics] = useState<ServerAnalyticsSnapshot | null>(null);
  const [adminIp, setAdminIp] = useState<string>('');
  const [newBlockIp, setNewBlockIp] = useState('');
  const [newBlockReason, setNewBlockReason] = useState('');

  function flash(type: 'ok' | 'err', text: string) {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }

  const loadProtectedData = useCallback(async () => {
    try {
      const [msgRes, ipRes, visRes] = await Promise.allSettled([
        getDocs(query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'blocked_ips'), orderBy('createdAt', 'desc'), limit(200))),
        getDocs(query(collection(db, 'visitor_logs'), orderBy('createdAt', 'desc'), limit(150))),
      ]);

      if (msgRes.status === 'fulfilled') {
        setMessages(
          msgRes.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomerMessage, 'id'>) }))
        );
      }

      let loadedIps: BlockedIpItem[] = [];
      if (ipRes.status === 'fulfilled') {
        loadedIps = ipRes.value.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BlockedIpItem, 'id'>),
        }));
        setBlockedIps(loadedIps);
      }

      if (visRes.status === 'fulfilled') {
        setVisitorLogs(
          visRes.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VisitorLogItem, 'id'>) }))
        );
      }

      // Optional Express server enrichment (gracefully skipped on static GitHub Pages)
      try {
        const [statusRes, analyticsRes] = await Promise.all([
          adminApiFetch<{ clientIp?: string }>('/api/admin/status'),
          adminApiFetch<ServerAnalyticsSnapshot>('/api/admin/analytics'),
        ]);
        if (statusRes.clientIp) setAdminIp(statusRes.clientIp);
        setServerAnalytics(analyticsRes);

        await syncBlockedIpsToServer(
          loadedIps.map((b) => ({ ip: b.ip, reason: b.reason, blockedBy: b.blockedBy }))
        );
      } catch (apiError) {
        if (apiError instanceof ApiUnavailableError) {
          setServerAnalytics(null);
        } else {
          console.error('Sunucu istatistikleri alınamadı:', apiError);
        }
      }
    } catch (error) {
      console.error('Yönetici verileri yüklenemedi:', error);
    }
  }, [syncBlockedIpsToServer]);

  useEffect(() => {
    void loadProtectedData();
  }, [loadProtectedData]);

  async function handleSaveContent(e: FormEvent) {
    e.preventDefault();
    const parsed = siteContentSchema.safeParse(contentForm);
    if (!parsed.success) {
      flash('err', parsed.error.issues[0]?.message || 'İçerik alanlarını kontrol ediniz.');
      return;
    }
    setBusy(true);
    try {
      await saveSiteContent(parsed.data);
      flash('ok', 'Değişiklikler veritabanına kaydedildi.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveService(e: FormEvent) {
    e.preventDefault();
    const parsed = serviceSchema.safeParse(svcDraft);
    if (!parsed.success) {
      flash('err', parsed.error.issues[0]?.message || 'Hizmet bilgilerini kontrol ediniz.');
      return;
    }
    setBusy(true);
    try {
      await saveService({
        id: svcDraft.id || `svc_${Date.now()}`,
        ...parsed.data,
      });
      setSvcDraft({
        id: '',
        title: '',
        shortDesc: '',
        detail: '',
        scope: '',
        imageUrl: '',
        order: services.length + 1,
      });
      flash('ok', 'Hizmet veritabanına kaydedildi.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Hizmet kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveMachine(e: FormEvent) {
    e.preventDefault();
    const parsed = machineSchema.safeParse(mchDraft);
    if (!parsed.success) {
      flash('err', parsed.error.issues[0]?.message || 'Makine bilgilerini kontrol ediniz.');
      return;
    }
    setBusy(true);
    try {
      await saveMachine({
        id: mchDraft.id || `mch_${Date.now()}`,
        ...parsed.data,
      });
      setMchDraft({
        id: '',
        name: '',
        category: 'Ekskavatör',
        count: 1,
        powerSpec: '',
        weightSpec: '',
        status: 'Aktif',
        description: '',
        imageUrl: '',
        order: machines.length + 1,
      });
      flash('ok', 'Makine kaydı güncellendi.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Makine kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveGallery(e: FormEvent) {
    e.preventDefault();
    const parsed = gallerySchema.safeParse(galDraft);
    if (!parsed.success) {
      flash('err', parsed.error.issues[0]?.message || 'Galeri bilgilerini kontrol ediniz.');
      return;
    }
    setBusy(true);
    try {
      await saveGalleryItem({
        id: galDraft.id || `gal_${Date.now()}`,
        ...parsed.data,
      });
      setGalDraft({
        id: '',
        title: '',
        category: 'Temel Kazısı',
        location: '',
        year: String(new Date().getFullYear()),
        description: '',
        imageUrl: '',
        order: gallery.length + 1,
      });
      flash('ok', 'Galeri fotoğrafı veritabanına eklendi.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Fotoğraf kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  }

  async function handleMessageStatus(id: string, status: MessageStatus) {
    try {
      await updateDoc(doc(db, 'messages', id), { status });
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
      flash('ok', `Mesaj durumu "${status}" olarak güncellendi.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `messages/${id}`);
    }
  }

  async function handleDeleteMessage(id: string) {
    try {
      await deleteDoc(doc(db, 'messages', id));
      setMessages((prev) => prev.filter((m) => m.id !== id));
      flash('ok', 'Mesaj silindi.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `messages/${id}`);
    }
  }

  async function handleBlockIp(ipToBlock: string, reasonText: string) {
    const cleanIp = ipToBlock.trim();
    if (!cleanIp) return;
    if (!isValidIpRuleClient(cleanIp)) {
      flash('err', 'Geçerli bir IPv4, IPv6 veya CIDR adresi giriniz.');
      return;
    }
    setBusy(true);
    const safeId = toSafeDocId(`ip_${cleanIp}`);
    const record = {
      ip: sanitizePlainText(cleanIp, 64),
      reason: sanitizePlainText(reasonText || 'Yönetici tarafından engellendi', 240),
      blockedBy: sanitizePlainText(user?.email || 'admin', 120),
      createdAt: serverTimestamp(),
    };
    try {
      // 1. Persist in Firestore blocked_ips (works on both Express & GitHub Pages)
      await setDoc(doc(db, 'blocked_ips', safeId), record);

      // 2. Enforce immediately on Express server when backend API is available
      let serverEnforced = false;
      try {
        await adminApiFetch('/api/admin/blocked-ips', {
          method: 'POST',
          body: JSON.stringify({
            ip: cleanIp,
            reason: record.reason,
          }),
        });
        serverEnforced = true;
      } catch (apiError) {
        if (!(apiError instanceof ApiUnavailableError)) {
          await deleteDoc(doc(db, 'blocked_ips', safeId)).catch(() => undefined);
          throw apiError;
        }
      }

      setBlockedIps((prev) => {
        const next = prev.filter((b) => b.id !== safeId);
        next.unshift({ id: safeId, ...record, createdAt: new Date().toISOString() });
        return next;
      });
      setNewBlockIp('');
      setNewBlockReason('');
      flash(
        'ok',
        serverEnforced
          ? `${cleanIp} adresi veritabanına kaydedildi ve sunucuda engellendi.`
          : `${cleanIp} adresi Firestore veritabanına kaydedildi.`
      );
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'IP engellenemedi.');
    } finally {
      setBusy(false);
    }
  }

  async function handleUnblockIp(item: BlockedIpItem) {
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'blocked_ips', item.id));
      try {
        await adminApiFetch(`/api/admin/blocked-ips?ip=${encodeURIComponent(item.ip)}`, {
          method: 'DELETE',
        });
      } catch (apiError) {
        if (!(apiError instanceof ApiUnavailableError)) {
          throw apiError;
        }
      }
      setBlockedIps((prev) => prev.filter((b) => b.id !== item.id));
      flash('ok', `${item.ip} engel listesinden kaldırıldı.`);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Engel kaldırılamadı.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSeed() {
    setBusy(true);
    try {
      await seedDefaultDatabase();
      flash('ok', 'Başlangıç verileri Firestore veritabanına aktarıldı.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Veri aktarımı başarısız.');
    } finally {
      setBusy(false);
    }
  }

  // Merge analytics metrics from Firestore logs + live server snapshot
  const desktopCount = Math.max(
    serverAnalytics?.desktopVisits || 0,
    visitorLogs.filter((v) => v.deviceType === 'desktop').length
  );
  const mobileCount = Math.max(
    serverAnalytics?.mobileVisits || 0,
    visitorLogs.filter((v) => v.deviceType === 'mobile').length
  );
  const totalVisits = desktopCount + mobileCount;
  const uniqueIpSet = new Set([
    ...visitorLogs.map((v) => v.ip),
    ...(serverAnalytics?.recentLogs || []).map((l) => l.ip),
  ]);
  const dailySeries =
    serverAnalytics?.dailySeries && serverAnalytics.dailySeries.length > 0
      ? serverAnalytics.dailySeries
      : buildDailySeriesFromLogs(visitorLogs);
  const recentLogs =
    serverAnalytics?.recentLogs && serverAnalytics.recentLogs.length > 0
      ? serverAnalytics.recentLogs
      : visitorLogs.slice(0, 50).map((log) => ({
          ip: log.ip,
          path: log.path,
          deviceType: log.deviceType,
          referrer: log.referrer,
          timestamp: toIsoTimestamp(log.createdAt, log.dateKey),
        }));
  const unreadMessages = messages.filter((m) => m.status === 'Yeni').length;

  const inputClass =
    'w-full bg-[#0A0A0A] border border-neutral-700 text-white placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#FACC15] transition-colors';
  const labelClass = 'block text-xs font-semibold text-neutral-300 mb-1.5';

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-[270px] shrink-0 bg-[#111111] border-b lg:border-b-0 lg:border-r border-neutral-800 flex flex-col">
        <div className="p-5 border-b border-neutral-800 flex items-center justify-between">
          <div>
            <p className="font-display text-2xl font-extrabold tracking-tight text-white leading-none">
              DEL <span className="text-[#FACC15]">HAFRİYAT</span>
            </p>
            <p className="text-xs text-neutral-400 mt-1">Yönetici Paneli</p>
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar lg:flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FACC15] text-[#0A0A0A] font-bold'
                    : 'text-neutral-300 hover:bg-neutral-800/70 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.id === 'messages' && unreadMessages > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums px-1.5 ${
                      active ? 'text-[#0A0A0A]' : 'text-[#FACC15]'
                    }`}
                  >
                    {unreadMessages}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block p-4 border-t border-neutral-800 space-y-2.5">
          <p className="text-xs text-neutral-400 truncate" title={user?.email || ''}>
            {user?.email}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="flex-1 h-9 border border-neutral-700 text-xs font-semibold text-neutral-200 hover:border-[#FACC15] hover:text-[#FACC15] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Siteye Dön
            </button>
            <button
              type="button"
              onClick={signOutAdmin}
              aria-label="Oturumu kapat"
              className="h-9 px-3 border border-neutral-700 text-neutral-300 hover:bg-red-950 hover:border-red-800 hover:text-red-100 flex items-center justify-center cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[64px] border-b border-neutral-800 px-6 flex items-center justify-between gap-4 bg-[#0D0D0D]">
          <h1 className="font-display text-2xl font-bold tracking-tight truncate">
            {NAV_ITEMS.find((n) => n.id === section)?.label}
          </h1>

          <div className="flex items-center gap-3 shrink-0">
            {!hasFirestoreSeed && (
              <button
                type="button"
                disabled={busy}
                onClick={handleSeed}
                className="h-9 px-3.5 bg-[#FACC15] text-[#0A0A0A] text-xs font-bold flex items-center gap-1.5 hover:bg-[#EAB308] disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                Varsayılan Veriyi Aktar
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadProtectedData()}
              aria-label="Verileri yenile"
              className="h-9 px-3 border border-neutral-700 text-neutral-300 hover:text-[#FACC15] hover:border-[#FACC15] flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Yenile</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="lg:hidden h-9 px-3 border border-neutral-700 text-xs font-semibold text-neutral-200 cursor-pointer"
            >
              Site
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 md:p-8 max-w-6xl w-full space-y-6">
          {notice && (
            <div
              role="status"
              className={`px-4 py-3 text-sm font-medium border flex items-center gap-2 ${
                notice.type === 'ok'
                  ? 'bg-[#1A1A0A] border-[#FACC15] text-[#FACC15]'
                  : 'bg-red-950/80 border-red-700 text-red-100'
              }`}
            >
              {notice.type === 'ok' && <Check className="w-4 h-4 shrink-0" />}
              {notice.text}
            </div>
          )}

          {/* 1. Ana Sayfa Yazıları */}
          {section === 'content' && (
            <form
              onSubmit={handleSaveContent}
              className="bg-[#141414] border border-neutral-800 p-6 space-y-5"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Üst Etiket / Bölge Notu</label>
                  <input
                    className={inputClass}
                    value={contentForm.heroBadge}
                    maxLength={80}
                    onChange={(e) => setContentForm({ ...contentForm, heroBadge: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Ana Buton Metni</label>
                  <input
                    className={inputClass}
                    value={contentForm.heroCtaText}
                    maxLength={50}
                    onChange={(e) =>
                      setContentForm({ ...contentForm, heroCtaText: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Ana Sayfa Başlığı (Hero)</label>
                <input
                  className={inputClass}
                  value={contentForm.heroTitle}
                  maxLength={120}
                  onChange={(e) => setContentForm({ ...contentForm, heroTitle: e.target.value })}
                />
              </div>

              <div>
                <label className={labelClass}>Ana Sayfa Açıklama Metni</label>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={contentForm.heroSubtitle}
                  maxLength={400}
                  onChange={(e) =>
                    setContentForm({ ...contentForm, heroSubtitle: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-neutral-800">
                <div>
                  <label className={labelClass}>Ekipman Sayısı Göstergesi</label>
                  <input
                    className={inputClass}
                    value={contentForm.statEquipmentCount}
                    maxLength={20}
                    onChange={(e) =>
                      setContentForm({ ...contentForm, statEquipmentCount: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>Uzman Kadro Göstergesi</label>
                  <input
                    className={inputClass}
                    value={contentForm.statStaffCount}
                    maxLength={20}
                    onChange={(e) =>
                      setContentForm({ ...contentForm, statStaffCount: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>Güvenlik Standardı Metni</label>
                  <input
                    className={inputClass}
                    value={contentForm.statSafetyLabel}
                    maxLength={60}
                    onChange={(e) =>
                      setContentForm({ ...contentForm, statSafetyLabel: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-neutral-800 space-y-4">
                <div>
                  <label className={labelClass}>Hakkımızda Başlığı</label>
                  <input
                    className={inputClass}
                    value={contentForm.aboutTitle}
                    maxLength={120}
                    onChange={(e) => setContentForm({ ...contentForm, aboutTitle: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Hakkımızda Metni</label>
                  <textarea
                    rows={4}
                    className={inputClass}
                    value={contentForm.aboutBody}
                    maxLength={1500}
                    onChange={(e) => setContentForm({ ...contentForm, aboutBody: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Vizyon & İlke Notu</label>
                  <textarea
                    rows={2}
                    className={inputClass}
                    value={contentForm.visionText}
                    maxLength={600}
                    onChange={(e) => setContentForm({ ...contentForm, visionText: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="bg-[#FACC15] text-[#0A0A0A] px-6 py-3 text-sm font-bold hover:bg-[#EAB308] disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Kaydediliyor...' : 'Yazıları Kaydet'}
              </button>
            </form>
          )}

          {/* 2. Hizmetler */}
          {section === 'services' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveService}
                className="bg-[#141414] border border-neutral-800 p-6 space-y-4"
              >
                <h2 className="font-display text-2xl font-bold">
                  {svcDraft.id ? 'Hizmeti Düzenle' : 'Yeni Hizmet Ekle'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className={labelClass}>Hizmet Adı *</label>
                    <input
                      required
                      className={inputClass}
                      value={svcDraft.title}
                      onChange={(e) => setSvcDraft({ ...svcDraft, title: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Sıra No</label>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      className={inputClass}
                      value={svcDraft.order}
                      onChange={(e) =>
                        setSvcDraft({ ...svcDraft, order: Number(e.target.value) })
                      }
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Kapsam Etiketi</label>
                    <input
                      className={inputClass}
                      placeholder="Arıtma tesisleri · Drenaj · Kanalizasyon"
                      value={svcDraft.scope}
                      onChange={(e) => setSvcDraft({ ...svcDraft, scope: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Görsel URL</label>
                    <input
                      className={inputClass}
                      placeholder="https://... veya /src/assets/images/..."
                      value={svcDraft.imageUrl}
                      onChange={(e) => setSvcDraft({ ...svcDraft, imageUrl: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Kısa Açıklama *</label>
                  <input
                    required
                    className={inputClass}
                    value={svcDraft.shortDesc}
                    onChange={(e) => setSvcDraft({ ...svcDraft, shortDesc: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Detaylı Teknik Açıklama *</label>
                  <textarea
                    required
                    rows={3}
                    className={inputClass}
                    value={svcDraft.detail}
                    onChange={(e) => setSvcDraft({ ...svcDraft, detail: e.target.value })}
                  />
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={busy}
                    className="bg-[#FACC15] text-[#0A0A0A] px-6 py-2.5 text-sm font-bold hover:bg-[#EAB308] cursor-pointer"
                  >
                    {svcDraft.id ? 'Güncelle' : 'Hizmet Ekle'}
                  </button>
                  {svcDraft.id && (
                    <button
                      type="button"
                      onClick={() =>
                        setSvcDraft({
                          id: '',
                          title: '',
                          shortDesc: '',
                          detail: '',
                          scope: '',
                          imageUrl: '',
                          order: services.length + 1,
                        })
                      }
                      className="px-4 py-2.5 text-sm text-neutral-300 border border-neutral-700 cursor-pointer"
                    >
                      İptal
                    </button>
                  )}
                </div>
              </form>

              <div className="divide-y divide-neutral-800 border border-neutral-800 bg-[#141414]">
                {services.map((svc) => (
                  <div
                    key={svc.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-20 h-14 shrink-0 overflow-hidden bg-black border border-neutral-800">
                        <SafeImage
                          src={svc.imageUrl}
                          alt={svc.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">{svc.title}</p>
                        <p className="text-xs text-neutral-400 truncate">{svc.shortDesc}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSvcDraft({ ...svc })}
                        className="px-3 py-1.5 border border-neutral-700 text-xs font-semibold hover:border-[#FACC15] hover:text-[#FACC15] cursor-pointer"
                      >
                        Düzenle
                      </button>
                      <button
                        type="button"
                        aria-label={`${svc.title} hizmetini sil`}
                        onClick={async () => {
                          await removeService(svc.id);
                          flash('ok', 'Hizmet silindi.');
                        }}
                        className="p-1.5 border border-neutral-700 text-neutral-400 hover:border-red-700 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Makine Parkuru */}
          {section === 'machines' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveMachine}
                className="bg-[#141414] border border-neutral-800 p-6 space-y-4"
              >
                <h2 className="font-display text-2xl font-bold">
                  {mchDraft.id ? 'Makineyi Düzenle' : 'Yeni Makine Ekle'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className={labelClass}>Makine Adı *</label>
                    <input
                      required
                      className={inputClass}
                      value={mchDraft.name}
                      onChange={(e) => setMchDraft({ ...mchDraft, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Kategori *</label>
                    <input
                      required
                      className={inputClass}
                      value={mchDraft.category}
                      onChange={(e) => setMchDraft({ ...mchDraft, category: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className={labelClass}>Adet *</label>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      required
                      className={inputClass}
                      value={mchDraft.count}
                      onChange={(e) =>
                        setMchDraft({ ...mchDraft, count: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Motor Gücü</label>
                    <input
                      className={inputClass}
                      placeholder="260 HP"
                      value={mchDraft.powerSpec}
                      onChange={(e) => setMchDraft({ ...mchDraft, powerSpec: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Tonaj / Kapasite</label>
                    <input
                      className={inputClass}
                      placeholder="35 Ton"
                      value={mchDraft.weightSpec}
                      onChange={(e) => setMchDraft({ ...mchDraft, weightSpec: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Durum</label>
                    <select
                      className={inputClass}
                      value={mchDraft.status}
                      onChange={(e) =>
                        setMchDraft({ ...mchDraft, status: e.target.value as MachineStatus })
                      }
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Sahada">Sahada</option>
                      <option value="Bakımda">Bakımda</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Açıklama</label>
                    <input
                      className={inputClass}
                      value={mchDraft.description}
                      onChange={(e) => setMchDraft({ ...mchDraft, description: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Görsel URL</label>
                    <input
                      className={inputClass}
                      value={mchDraft.imageUrl}
                      onChange={(e) => setMchDraft({ ...mchDraft, imageUrl: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={busy}
                    className="bg-[#FACC15] text-[#0A0A0A] px-6 py-2.5 text-sm font-bold hover:bg-[#EAB308] cursor-pointer"
                  >
                    {mchDraft.id ? 'Güncelle' : 'Makine Ekle'}
                  </button>
                  {mchDraft.id && (
                    <button
                      type="button"
                      onClick={() =>
                        setMchDraft({
                          id: '',
                          name: '',
                          category: 'Ekskavatör',
                          count: 1,
                          powerSpec: '',
                          weightSpec: '',
                          status: 'Aktif',
                          description: '',
                          imageUrl: '',
                          order: machines.length + 1,
                        })
                      }
                      className="px-4 py-2.5 text-sm text-neutral-300 border border-neutral-700 cursor-pointer"
                    >
                      İptal
                    </button>
                  )}
                </div>
              </form>

              <div className="overflow-x-auto border border-neutral-800 bg-[#141414]">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-neutral-800 text-xs text-neutral-400">
                      <th className="py-3 px-4">Makine</th>
                      <th className="py-3 px-4">Sınıf</th>
                      <th className="py-3 px-4 text-right">Adet</th>
                      <th className="py-3 px-4">Durum</th>
                      <th className="py-3 px-4 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800">
                    {machines.map((m) => (
                      <tr key={m.id}>
                        <td className="py-3 px-4 font-semibold text-white">{m.name}</td>
                        <td className="py-3 px-4 text-neutral-300">{m.category}</td>
                        <td className="py-3 px-4 text-right font-mono text-[#FACC15] tabular-nums">
                          {m.count}
                        </td>
                        <td className="py-3 px-4 text-neutral-200">{m.status}</td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setMchDraft({ ...m })}
                            className="px-2.5 py-1 border border-neutral-700 text-xs hover:border-[#FACC15] hover:text-[#FACC15] cursor-pointer"
                          >
                            Düzenle
                          </button>
                          <button
                            type="button"
                            aria-label={`${m.name} sil`}
                            onClick={async () => {
                              await removeMachine(m.id);
                              flash('ok', 'Makine silindi.');
                            }}
                            className="p-1.5 border border-neutral-700 text-neutral-400 hover:border-red-700 hover:text-red-300 inline-flex align-middle cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. Fotoğraf Galerisi */}
          {section === 'gallery' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveGallery}
                className="bg-[#141414] border border-neutral-800 p-6 space-y-4"
              >
                <h2 className="font-display text-2xl font-bold">
                  {galDraft.id ? 'Fotoğrafı Düzenle' : 'Yeni Fotoğraf Ekle'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Başlık *</label>
                    <input
                      required
                      className={inputClass}
                      value={galDraft.title}
                      onChange={(e) => setGalDraft({ ...galDraft, title: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Kategori *</label>
                    <input
                      required
                      className={inputClass}
                      placeholder="Temel Kazısı / Enerji & OSB / Altyapı / Yıkım"
                      value={galDraft.category}
                      onChange={(e) => setGalDraft({ ...galDraft, category: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className={labelClass}>Görsel URL *</label>
                    <input
                      required
                      className={inputClass}
                      placeholder="https://... veya /src/assets/images/..."
                      value={galDraft.imageUrl}
                      onChange={(e) => setGalDraft({ ...galDraft, imageUrl: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Yıl</label>
                    <input
                      className={inputClass}
                      value={galDraft.year}
                      onChange={(e) => setGalDraft({ ...galDraft, year: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Konum / Şantiye</label>
                    <input
                      className={inputClass}
                      value={galDraft.location}
                      onChange={(e) => setGalDraft({ ...galDraft, location: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Açıklama</label>
                    <input
                      className={inputClass}
                      value={galDraft.description}
                      onChange={(e) =>
                        setGalDraft({ ...galDraft, description: e.target.value })
                      }
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="bg-[#FACC15] text-[#0A0A0A] px-6 py-2.5 text-sm font-bold hover:bg-[#EAB308] cursor-pointer"
                >
                  {galDraft.id ? 'Güncelle' : 'Galeride Yayınla'}
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {gallery.map((g) => (
                  <div
                    key={g.id}
                    className="bg-[#141414] border border-neutral-800 overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-black">
                      <SafeImage
                        src={g.imageUrl}
                        alt={g.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#FACC15] mb-0.5">
                          {g.category} · {g.year}
                        </p>
                        <p className="font-semibold text-white text-sm">{g.title}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setGalDraft({ ...g })}
                          className="flex-1 py-1.5 border border-neutral-700 text-xs font-semibold hover:border-[#FACC15] cursor-pointer"
                        >
                          Düzenle
                        </button>
                        <button
                          type="button"
                          aria-label={`${g.title} fotoğrafını sil`}
                          onClick={async () => {
                            await removeGalleryItem(g.id);
                            flash('ok', 'Fotoğraf silindi.');
                          }}
                          className="p-1.5 border border-neutral-700 text-neutral-400 hover:border-red-700 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. İletişim Bilgileri */}
          {section === 'contacts' && (
            <form
              onSubmit={handleSaveContent}
              className="bg-[#141414] border border-neutral-800 p-6 space-y-5"
            >
              <div>
                <label className={labelClass}>Resmi Şirket Unvanı</label>
                <input
                  className={inputClass}
                  value={contentForm.companyFullName}
                  onChange={(e) =>
                    setContentForm({ ...contentForm, companyFullName: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Kurumsal E-posta *</label>
                  <input
                    type="email"
                    required
                    className={inputClass}
                    value={contentForm.email}
                    onChange={(e) => setContentForm({ ...contentForm, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>İkincil E-posta</label>
                  <input
                    type="email"
                    className={inputClass}
                    value={contentForm.secondaryEmail}
                    onChange={(e) =>
                      setContentForm({ ...contentForm, secondaryEmail: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Adres / Merkez Bilgisi</label>
                  <input
                    className={inputClass}
                    value={contentForm.address}
                    onChange={(e) => setContentForm({ ...contentForm, address: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Çalışma Saatleri</label>
                  <input
                    className={inputClass}
                    value={contentForm.workingHours}
                    onChange={(e) =>
                      setContentForm({ ...contentForm, workingHours: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold">Yetkili Telefon Rehberi</h2>
                  {contentForm.contacts.length < 8 && (
                    <button
                      type="button"
                      onClick={() =>
                        setContentForm({
                          ...contentForm,
                          contacts: [
                            ...contentForm.contacts,
                            { name: '', role: '', phone: '' },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FACC15] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Yetkili Ekle
                    </button>
                  )}
                </div>

                {contentForm.contacts.map((person, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pb-3 border-b border-neutral-800/70"
                  >
                    <div className="md:col-span-4">
                      <label className={labelClass}>Ad Soyad</label>
                      <input
                        className={inputClass}
                        value={person.name}
                        onChange={(e) => {
                          const next = [...contentForm.contacts];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setContentForm({ ...contentForm, contacts: next });
                        }}
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label className={labelClass}>Görev</label>
                      <input
                        className={inputClass}
                        value={person.role}
                        onChange={(e) => {
                          const next = [...contentForm.contacts];
                          next[idx] = { ...next[idx], role: e.target.value };
                          setContentForm({ ...contentForm, contacts: next });
                        }}
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className={labelClass}>Telefon</label>
                      <input
                        className={inputClass}
                        value={person.phone}
                        onChange={(e) => {
                          const next = [...contentForm.contacts];
                          next[idx] = { ...next[idx], phone: e.target.value };
                          setContentForm({ ...contentForm, contacts: next });
                        }}
                      />
                    </div>
                    <div className="md:col-span-1">
                      {contentForm.contacts.length > 1 && (
                        <button
                          type="button"
                          aria-label="Yetkiliyi sil"
                          onClick={() =>
                            setContentForm({
                              ...contentForm,
                              contacts: contentForm.contacts.filter((_, i) => i !== idx),
                            })
                          }
                          className="w-full h-[42px] border border-neutral-700 text-neutral-400 hover:border-red-700 hover:text-red-300 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="bg-[#FACC15] text-[#0A0A0A] px-6 py-3 text-sm font-bold hover:bg-[#EAB308] cursor-pointer"
              >
                {busy ? 'Kaydediliyor...' : 'İletişim Bilgilerini Kaydet'}
              </button>
            </form>
          )}

          {/* 6. Müşteri Mesajları */}
          {section === 'messages' && (
            <div className="space-y-4">
              {messages.length === 0 ? (
                <div className="bg-[#141414] border border-neutral-800 p-12 text-center text-sm text-neutral-400">
                  Henüz müşteri mesajı bulunmuyor. İletişim formundan gönderilen talepler burada
                  listelenir.
                </div>
              ) : (
                messages.map((msg) => (
                  <article
                    key={msg.id}
                    className="bg-[#141414] border border-neutral-800 p-5 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-white">
                          {msg.senderName}
                          <span className="text-neutral-500 font-normal text-xs ml-2">
                            · {msg.serviceType}
                          </span>
                        </p>
                        <p className="text-xs font-mono text-neutral-400 tabular-nums mt-0.5">
                          {msg.phone}
                          {msg.email ? ` · ${msg.email}` : ''} · {msg.deviceType === 'mobile' ? 'Mobil' : 'Masaüstü'} · IP: {msg.ipAddress}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          msg.status === 'Yeni'
                            ? 'text-[#FACC15]'
                            : msg.status === 'Yanıtlandı'
                            ? 'text-white'
                            : 'text-neutral-400'
                        }`}
                      >
                        {msg.status}
                      </span>
                    </div>

                    <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap">
                      {msg.message}
                    </p>

                    <div className="pt-3 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {(['Yeni', 'Okundu', 'Yanıtlandı'] as MessageStatus[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => void handleMessageStatus(msg.id, st)}
                            className={`px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                              msg.status === st
                                ? 'bg-[#FACC15] text-[#0A0A0A] border-[#FACC15]'
                                : 'border-neutral-700 text-neutral-300 hover:border-neutral-500'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSection('security');
                            setNewBlockIp(msg.ipAddress);
                            setNewBlockReason(`Spam mesaj: ${msg.senderName}`);
                          }}
                          className="px-3 py-1.5 text-xs font-semibold border border-neutral-700 text-neutral-300 hover:border-[#FACC15] hover:text-[#FACC15] cursor-pointer"
                        >
                          IP Engelle
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteMessage(msg.id)}
                          className="p-1.5 border border-neutral-700 text-neutral-400 hover:border-red-700 hover:text-red-300 cursor-pointer"
                          aria-label="Mesajı sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* 7. Ziyaretçi İstatistikleri */}
          {section === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#FACC15] text-[#0A0A0A] p-5">
                  <p className="text-xs font-semibold mb-1">Toplam Ziyaret</p>
                  <p className="font-display text-4xl font-extrabold tabular-nums">
                    {totalVisits}
                  </p>
                </div>
                <div className="bg-[#141414] border border-neutral-800 p-5">
                  <p className="text-xs text-neutral-400 mb-1">Masaüstü / Mobil</p>
                  <p className="font-display text-3xl font-extrabold tabular-nums text-white">
                    {desktopCount} / {mobileCount}
                  </p>
                </div>
                <div className="bg-[#141414] border border-neutral-800 p-5">
                  <p className="text-xs text-neutral-400 mb-1">Benzersiz IP</p>
                  <p className="font-display text-4xl font-extrabold tabular-nums text-white">
                    {uniqueIpSet.size}
                  </p>
                </div>
                <div className="bg-[#141414] border border-neutral-800 p-5">
                  <p className="text-xs text-neutral-400 mb-1">Engellenen İstek</p>
                  <p className="font-display text-4xl font-extrabold tabular-nums text-[#FACC15]">
                    {serverAnalytics?.blockedAttempts || 0}
                  </p>
                </div>
              </div>

              <div className="bg-[#141414] border border-neutral-800 p-6">
                <h2 className="font-display text-2xl font-bold mb-4">
                  Son 7 Günlük Ziyaret Dağılımı
                </h2>
                <VisitorChart data={dailySeries} />
              </div>

              <div className="bg-[#141414] border border-neutral-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-800">
                  <h2 className="font-display text-2xl font-bold">Son Ziyaret Kayıtları</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#111111] border-b border-neutral-800 text-neutral-400">
                        <th className="py-3 px-4">IP Adresi</th>
                        <th className="py-3 px-4">Sayfa</th>
                        <th className="py-3 px-4">Cihaz</th>
                        <th className="py-3 px-4">Kaynak</th>
                        <th className="py-3 px-4 text-right">Tarih</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/80 font-mono tabular-nums">
                      {recentLogs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-neutral-400 font-sans">
                            Henüz ziyaretçi kaydı bulunmuyor.
                          </td>
                        </tr>
                      ) : (
                        recentLogs.map((log, i) => (
                          <tr key={`${log.ip}-${i}`}>
                            <td className="py-3 px-4 text-[#FACC15]">{log.ip}</td>
                            <td className="py-3 px-4 text-neutral-200">{log.path}</td>
                            <td className="py-3 px-4 text-neutral-300 font-sans">
                              {log.deviceType === 'mobile' ? 'Mobil' : 'Masaüstü'}
                            </td>
                            <td className="py-3 px-4 text-neutral-400 font-sans">
                              {log.referrer}
                            </td>
                            <td className="py-3 px-4 text-right text-neutral-400">
                              {new Date(log.timestamp).toLocaleString('tr-TR')}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 8. IP Adresi Engelleme */}
          {section === 'security' && (
            <div className="space-y-6">
              <div className="bg-[#141414] border border-neutral-800 p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <h2 className="font-display text-2xl font-bold">Yeni IP Kuralı Ekle</h2>
                  {adminIp && (
                    <p className="text-xs font-mono text-neutral-400 tabular-nums">
                      Aktif yönetici IP: <span className="text-white">{adminIp}</span>
                    </p>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleBlockIp(newBlockIp, newBlockReason);
                  }}
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
                >
                  <div className="md:col-span-4">
                    <label className={labelClass}>IP Adresi veya CIDR *</label>
                    <input
                      required
                      placeholder="Örn. 185.44.12.9 veya 10.0.0.0/24"
                      className={`${inputClass} font-mono`}
                      value={newBlockIp}
                      onChange={(e) => setNewBlockIp(e.target.value)}
                    />
                  </div>
                  <div className="md:col-span-6">
                    <label className={labelClass}>Engelleme Nedeni</label>
                    <input
                      placeholder="Şüpheli trafik, spam mesaj vb."
                      className={inputClass}
                      value={newBlockReason}
                      onChange={(e) => setNewBlockReason(e.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full h-[42px] bg-[#FACC15] text-[#0A0A0A] text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-[#EAB308] cursor-pointer"
                    >
                      <Ban className="w-4 h-4" />
                      Engelle
                    </button>
                  </div>
                </form>
                <p className="text-xs text-neutral-400 mt-4 leading-relaxed">
                  Engellenen IP adresleri Firestore veritabanına kaydedilir ve sunucu tarafındaki
                  güvenlik katmanı tarafından HTTP 403 yanıtıyla anında reddedilir.
                </p>
              </div>

              <div className="bg-[#141414] border border-neutral-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold">Engellenen IP Adresleri</h2>
                  <span className="font-mono text-xs text-[#FACC15] tabular-nums">
                    {blockedIps.length} aktif kural
                  </span>
                </div>
                {blockedIps.length === 0 ? (
                  <div className="p-10 text-center text-sm text-neutral-400">
                    Şu anda engellenmiş IP adresi bulunmuyor.
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-800">
                    {blockedIps.map((item) => (
                      <div
                        key={item.id}
                        className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-mono text-sm font-bold text-[#FACC15] tabular-nums">
                            {item.ip}
                          </p>
                          <p className="text-xs text-neutral-300 mt-0.5">{item.reason}</p>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUnblockIp(item)}
                          className="px-4 py-2 border border-neutral-700 text-xs font-semibold text-white hover:border-[#FACC15] hover:text-[#FACC15] cursor-pointer shrink-0"
                        >
                          Engeli Kaldır
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
