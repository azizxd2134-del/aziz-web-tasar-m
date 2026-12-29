import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_GALLERY,
  DEFAULT_MACHINES,
  DEFAULT_SERVICES,
  DEFAULT_SITE_CONTENT,
} from '../data/defaultContent';
import {
  adminApiFetch,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type {
  GalleryItem,
  MachineItem,
  ServiceItem,
  SiteContent,
} from '../types/site';
import {
  getTodayDateKey,
  sanitizePlainText,
  toSafeDocId,
} from '../utils/validation';

interface SiteDataContextValue {
  content: SiteContent;
  services: ServiceItem[];
  machines: MachineItem[];
  gallery: GalleryItem[];
  loading: boolean;
  hasFirestoreSeed: boolean;
  refreshPublicData: () => Promise<void>;
  saveSiteContent: (next: Omit<SiteContent, 'updatedAt'>) => Promise<void>;
  saveService: (item: Omit<ServiceItem, 'updatedAt'>) => Promise<void>;
  removeService: (id: string) => Promise<void>;
  saveMachine: (item: Omit<MachineItem, 'updatedAt'>) => Promise<void>;
  removeMachine: (id: string) => Promise<void>;
  saveGalleryItem: (item: Omit<GalleryItem, 'updatedAt'>) => Promise<void>;
  removeGalleryItem: (id: string) => Promise<void>;
  seedDefaultDatabase: () => Promise<void>;
  submitCustomerMessage: (payload: {
    senderName: string;
    phone: string;
    email: string;
    serviceType: string;
    message: string;
    website?: string;
    deviceType: 'desktop' | 'mobile';
  }) => Promise<void>;
  syncBlockedIpsToServer: (
    rules: Array<{ ip: string; reason: string; blockedBy: string }>
  ) => Promise<void>;
}

const SiteDataContext = createContext<SiteDataContextValue | null>(null);

export function SiteDataProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [machines, setMachines] = useState<MachineItem[]>(DEFAULT_MACHINES);
  const [gallery, setGallery] = useState<GalleryItem[]>(DEFAULT_GALLERY);
  const [loading, setLoading] = useState(true);
  const [hasFirestoreSeed, setHasFirestoreSeed] = useState(false);

  const refreshPublicData = useCallback(async () => {
    setLoading(true);
    try {
      const [contentSnap, servicesSnap, machinesSnap, gallerySnap] = await Promise.all([
        getDoc(doc(db, 'site_content', 'main')).catch(() => null),
        getDocs(collection(db, 'services')).catch(() => null),
        getDocs(collection(db, 'machines')).catch(() => null),
        getDocs(collection(db, 'gallery')).catch(() => null),
      ]);

      if (contentSnap && contentSnap.exists()) {
        setContent(contentSnap.data() as SiteContent);
        setHasFirestoreSeed(true);
      }

      if (servicesSnap && !servicesSnap.empty) {
        const list = servicesSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }))
          .sort((a, b) => a.order - b.order);
        setServices(list);
      }

      if (machinesSnap && !machinesSnap.empty) {
        const list = machinesSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<MachineItem, 'id'>) }))
          .sort((a, b) => a.order - b.order);
        setMachines(list);
      }

      if (gallerySnap && !gallerySnap.empty) {
        const list = gallerySnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }))
          .sort((a, b) => a.order - b.order);
        setGallery(list);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicData();
  }, [refreshPublicData]);

  // Track real page visit once per session/route change
  useEffect(() => {
    const sessionKey = `del_visit_${window.location.pathname}`;
    if (sessionStorage.getItem(sessionKey)) return;
    sessionStorage.setItem(sessionKey, '1');

    const deviceType: 'desktop' | 'mobile' = window.innerWidth < 768 ? 'mobile' : 'desktop';
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: window.location.pathname,
        referrer: document.referrer || '',
        deviceType,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (meta) => {
        if (!meta || !meta.ok) return;
        const logId = `vis_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        try {
          await setDoc(doc(db, 'visitor_logs', logId), {
            ip: sanitizePlainText(String(meta.ip || 'unknown'), 64),
            path: sanitizePlainText(String(meta.path || '/'), 160),
            deviceType: meta.deviceType === 'mobile' ? 'mobile' : 'desktop',
            referrer: sanitizePlainText(String(meta.referrer || 'Doğrudan'), 240),
            dateKey: String(meta.dateKey || getTodayDateKey()),
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log
        }
      })
      .catch(() => {
        // Non-blocking telemetry
      });
  }, []);

  async function saveSiteContent(next: Omit<SiteContent, 'updatedAt'>) {
    const target = doc(db, 'site_content', 'main');
    const payload = {
      heroTitle: sanitizePlainText(next.heroTitle, 120),
      heroSubtitle: sanitizePlainText(next.heroSubtitle, 400),
      heroCtaText: sanitizePlainText(next.heroCtaText, 50),
      heroBadge: sanitizePlainText(next.heroBadge || '', 80),
      aboutTitle: sanitizePlainText(next.aboutTitle, 120),
      aboutBody: sanitizePlainText(next.aboutBody, 1500),
      visionText: sanitizePlainText(next.visionText || '', 600),
      companyFullName: sanitizePlainText(next.companyFullName, 200),
      email: sanitizePlainText(next.email, 120),
      secondaryEmail: sanitizePlainText(next.secondaryEmail || '', 120),
      address: sanitizePlainText(next.address || '', 300),
      workingHours: sanitizePlainText(next.workingHours || '', 120),
      regionCoverage: sanitizePlainText(next.regionCoverage || '', 120),
      statEquipmentCount: sanitizePlainText(next.statEquipmentCount || '', 20),
      statStaffCount: sanitizePlainText(next.statStaffCount || '', 20),
      statSafetyLabel: sanitizePlainText(next.statSafetyLabel || '', 60),
      contacts: next.contacts.slice(0, 8).map((c) => ({
        name: sanitizePlainText(c.name, 80),
        role: sanitizePlainText(c.role, 80),
        phone: sanitizePlainText(c.phone, 30),
      })),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(target, payload);
      setContent({ ...payload, updatedAt: new Date().toISOString() });
      setHasFirestoreSeed(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'site_content/main');
    }
  }

  async function saveService(item: Omit<ServiceItem, 'updatedAt'>) {
    const safeId = toSafeDocId(item.id || `svc_${Date.now()}`);
    const payload = {
      title: sanitizePlainText(item.title, 100),
      shortDesc: sanitizePlainText(item.shortDesc, 240),
      detail: sanitizePlainText(item.detail, 1000),
      scope: sanitizePlainText(item.scope, 160),
      imageUrl: sanitizePlainText(item.imageUrl, 500),
      order: Number(item.order) || 0,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'services', safeId), payload);
      setServices((prev) => {
        const next = prev.filter((s) => s.id !== safeId);
        next.push({ id: safeId, ...payload, updatedAt: new Date().toISOString() });
        return next.sort((a, b) => a.order - b.order);
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `services/${safeId}`);
    }
  }

  async function removeService(id: string) {
    const safeId = toSafeDocId(id);
    try {
      await deleteDoc(doc(db, 'services', safeId));
      setServices((prev) => prev.filter((s) => s.id !== safeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `services/${safeId}`);
    }
  }

  async function saveMachine(item: Omit<MachineItem, 'updatedAt'>) {
    const safeId = toSafeDocId(item.id || `mch_${Date.now()}`);
    const payload = {
      name: sanitizePlainText(item.name, 100),
      category: sanitizePlainText(item.category, 60),
      count: Math.max(1, Math.min(999, Math.round(Number(item.count) || 1))),
      powerSpec: sanitizePlainText(item.powerSpec, 80),
      weightSpec: sanitizePlainText(item.weightSpec, 80),
      status: item.status,
      description: sanitizePlainText(item.description, 400),
      imageUrl: sanitizePlainText(item.imageUrl, 500),
      order: Number(item.order) || 0,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'machines', safeId), payload);
      setMachines((prev) => {
        const next = prev.filter((m) => m.id !== safeId);
        next.push({ id: safeId, ...payload, updatedAt: new Date().toISOString() });
        return next.sort((a, b) => a.order - b.order);
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `machines/${safeId}`);
    }
  }

  async function removeMachine(id: string) {
    const safeId = toSafeDocId(id);
    try {
      await deleteDoc(doc(db, 'machines', safeId));
      setMachines((prev) => prev.filter((m) => m.id !== safeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `machines/${safeId}`);
    }
  }

  async function saveGalleryItem(item: Omit<GalleryItem, 'updatedAt'>) {
    const safeId = toSafeDocId(item.id || `gal_${Date.now()}`);
    const payload = {
      title: sanitizePlainText(item.title, 120),
      category: sanitizePlainText(item.category, 60),
      location: sanitizePlainText(item.location, 100),
      year: sanitizePlainText(item.year, 10),
      description: sanitizePlainText(item.description, 500),
      imageUrl: sanitizePlainText(item.imageUrl, 500),
      order: Number(item.order) || 0,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'gallery', safeId), payload);
      setGallery((prev) => {
        const next = prev.filter((g) => g.id !== safeId);
        next.push({ id: safeId, ...payload, updatedAt: new Date().toISOString() });
        return next.sort((a, b) => a.order - b.order);
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `gallery/${safeId}`);
    }
  }

  async function removeGalleryItem(id: string) {
    const safeId = toSafeDocId(id);
    try {
      await deleteDoc(doc(db, 'gallery', safeId));
      setGallery((prev) => prev.filter((g) => g.id !== safeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `gallery/${safeId}`);
    }
  }

  async function seedDefaultDatabase() {
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'site_content', 'main'), {
        ...DEFAULT_SITE_CONTENT,
        updatedAt: serverTimestamp(),
      });
      for (const s of DEFAULT_SERVICES) {
        const { id, ...rest } = s;
        batch.set(doc(db, 'services', id), { ...rest, updatedAt: serverTimestamp() });
      }
      for (const m of DEFAULT_MACHINES) {
        const { id, ...rest } = m;
        batch.set(doc(db, 'machines', id), { ...rest, updatedAt: serverTimestamp() });
      }
      for (const g of DEFAULT_GALLERY) {
        const { id, ...rest } = g;
        batch.set(doc(db, 'gallery', id), { ...rest, updatedAt: serverTimestamp() });
      }
      await batch.commit();
      setHasFirestoreSeed(true);
      await refreshPublicData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
    }
  }

  async function submitCustomerMessage(payload: {
    senderName: string;
    phone: string;
    email: string;
    serviceType: string;
    message: string;
    website?: string;
    deviceType: 'desktop' | 'mobile';
  }) {
    // Step 1: Server-side IP block, rate limit, honeypot & Zod validation
    const validateRes = await fetch('/api/contact/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const validated = (await validateRes.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      ipAddress?: string;
      deviceType?: 'desktop' | 'mobile';
      sanitized?: {
        senderName: string;
        phone: string;
        email: string;
        serviceType: string;
        message: string;
      };
    };

    if (!validateRes.ok || !validated.ok || !validated.sanitized) {
      throw new Error(validated.error || 'Mesajınız doğrulanamadı. Lütfen bilgileri kontrol ediniz.');
    }

    // Step 2: Persist directly to Firestore messages collection
    const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      await setDoc(doc(db, 'messages', msgId), {
        senderName: validated.sanitized.senderName,
        phone: validated.sanitized.phone,
        email: validated.sanitized.email,
        serviceType: validated.sanitized.serviceType,
        message: validated.sanitized.message,
        status: 'Yeni',
        ipAddress: sanitizePlainText(validated.ipAddress || 'unknown', 64),
        deviceType: validated.deviceType === 'mobile' ? 'mobile' : 'desktop',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `messages/${msgId}`);
    }
  }

  async function syncBlockedIpsToServer(
    rules: Array<{ ip: string; reason: string; blockedBy: string }>
  ) {
    await adminApiFetch('/api/admin/blocked-ips/sync', {
      method: 'POST',
      body: JSON.stringify({ rules }),
    });
  }

  // Keep unused imports clean (getDocs/orderBy/limit/updateDoc available for admin dashboard directly)
  void orderBy;
  void limit;
  void updateDoc;

  return (
    <SiteDataContext.Provider
      value={{
        content,
        services,
        machines,
        gallery,
        loading,
        hasFirestoreSeed,
        refreshPublicData,
        saveSiteContent,
        saveService,
        removeService,
        saveMachine,
        removeMachine,
        saveGalleryItem,
        removeGalleryItem,
        seedDefaultDatabase,
        submitCustomerMessage,
        syncBlockedIpsToServer,
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData(): SiteDataContextValue {
  const ctx = useContext(SiteDataContext);
  if (!ctx) throw new Error('useSiteData must be used inside SiteDataProvider');
  return ctx;
}
