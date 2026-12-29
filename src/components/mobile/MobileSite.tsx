import { useMemo, useState } from 'react';
import {
  Building2,
  ChevronRight,
  Home,
  Mail,
  Phone,
  Send,
  Truck,
  X,
} from 'lucide-react';
import { FLEET_IMAGE } from '../../data/defaultContent';
import { useSiteData } from '../../contexts/SiteDataContext';
import { toPhoneHref } from '../../utils/validation';
import { ContactForm } from '../ContactForm';
import { GalleryLightbox } from '../GalleryLightbox';
import { SafeImage } from '../SafeImage';

type MobileTab = 'home' | 'services' | 'fleet' | 'contact';

interface MobileSiteProps {
  onNavigateAdmin: () => void;
}

export function MobileSite({ onNavigateAdmin }: MobileSiteProps) {
  const { content, services, machines, gallery } = useSiteData();
  const [activeTab, setActiveTab] = useState<MobileTab>('home');
  const [callSheetOpen, setCallSheetOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [galleryCategory, setGalleryCategory] = useState('Tümü');

  const categories = useMemo(() => {
    const unique = new Set(gallery.map((g) => g.category).filter(Boolean));
    return ['Tümü', ...Array.from(unique)];
  }, [gallery]);

  const filteredGallery = useMemo(() => {
    if (galleryCategory === 'Tümü') return gallery;
    return gallery.filter((g) => g.category === galleryCategory);
  }, [galleryCategory, gallery]);

  const totalMachines = useMemo(
    () => machines.reduce((sum, m) => sum + (Number(m.count) || 0), 0),
    [machines]
  );

  function goTab(tab: MobileTab) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white pb-20">
      {/* Compact 52px Mobile Top App Bar */}
      <header className="sticky top-0 z-30 h-[52px] bg-[#0A0A0A]/95 backdrop-blur-md border-b border-neutral-800 px-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => goTab('home')}
          className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap cursor-pointer"
        >
          DEL <span className="text-[#FACC15]">HAFRİYAT</span>
        </button>

        <button
          type="button"
          onClick={() => setCallSheetOpen(true)}
          aria-label="Hızlı arama aç"
          className="min-h-[38px] px-3.5 bg-[#FACC15] text-[#0A0A0A] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Phone className="w-3.5 h-3.5" />
          Hemen Ara
        </button>
      </header>

      <main className="px-4 pt-4 space-y-6">
        {activeTab === 'home' && (
          <>
            {/* Mobile Hero Card */}
            <section className="relative overflow-hidden border border-neutral-800 bg-[#141414]">
              <div className="relative h-64 overflow-hidden">
                <SafeImage
                  src={FLEET_IMAGE}
                  alt="DEL HAFRİYAT modern iş makineleri ve saha operasyonu"
                  className="w-full h-full object-cover object-center"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/55 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="text-[11px] font-semibold tracking-wider text-[#FACC15] uppercase mb-1.5">
                    {content.heroBadge}
                  </p>
                  <h1 className="font-display text-3xl font-extrabold leading-[1.05] text-white">
                    {content.heroTitle}
                  </h1>
                </div>
              </div>
              <div className="p-4 space-y-4">
                <p className="text-sm text-neutral-300 leading-relaxed">
                  {content.heroSubtitle}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => goTab('contact')}
                    className="h-12 bg-[#FACC15] text-[#0A0A0A] text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Teklif Al
                  </button>
                  <button
                    type="button"
                    onClick={() => setCallSheetOpen(true)}
                    className="h-12 bg-[#1D1D1D] border border-neutral-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Phone className="w-4 h-4 text-[#FACC15]" />
                    Yetkili Ara
                  </button>
                </div>
              </div>
            </section>

            {/* Compact 2x2 Key Metrics */}
            <section className="grid grid-cols-2 gap-3">
              <div className="bg-[#FACC15] text-[#0A0A0A] p-4">
                <p className="font-display text-3xl font-extrabold tabular-nums leading-none">
                  {content.statEquipmentCount}
                </p>
                <p className="text-xs font-semibold mt-1">Modern Ekipman</p>
              </div>
              <div className="bg-white text-[#0A0A0A] p-4">
                <p className="font-display text-3xl font-extrabold tabular-nums leading-none">
                  {content.statStaffCount}
                </p>
                <p className="text-xs font-semibold mt-1">Uzman Kadro</p>
              </div>
            </section>

            {/* Swipeable Services Strip */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-2xl font-bold text-white">
                  Hizmet Alanlarımız
                </h2>
                <button
                  type="button"
                  onClick={() => goTab('services')}
                  className="text-xs font-semibold text-[#FACC15] flex items-center gap-0.5 cursor-pointer"
                >
                  Tümü
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 px-4 pb-1">
                {services.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => goTab('services')}
                    className="snap-start shrink-0 w-[260px] text-left bg-[#141414] border border-neutral-800 overflow-hidden cursor-pointer"
                  >
                    <div className="h-32 bg-black">
                      <SafeImage
                        src={svc.imageUrl}
                        alt={svc.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3.5">
                      <h3 className="font-display text-xl font-bold text-white leading-snug mb-1">
                        {svc.title}
                      </h3>
                      <p className="text-xs text-neutral-400 line-clamp-2">
                        {svc.shortDesc}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Mobile Photo Gallery */}
            <section>
              <h2 className="font-display text-2xl font-bold text-white mb-3">
                Fotoğraf Galerisi
              </h2>
              <div className="flex gap-2 overflow-x-auto no-scrollbar mb-3">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGalleryCategory(cat)}
                    className={`min-h-[36px] px-3.5 text-xs font-bold shrink-0 whitespace-nowrap cursor-pointer ${
                      galleryCategory === cat
                        ? 'bg-[#FACC15] text-[#0A0A0A]'
                        : 'bg-[#161616] text-neutral-300 border border-neutral-800'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {filteredGallery.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="text-left bg-[#141414] border border-neutral-800 overflow-hidden cursor-pointer"
                  >
                    <div className="aspect-[4/3] bg-black">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="p-2.5 text-xs font-semibold text-white line-clamp-2">
                      {item.title}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            {/* Corporate Summary & Discreet Admin Link */}
            <section className="bg-[#141414] border border-neutral-800 p-4 space-y-3">
              <h2 className="font-display text-2xl font-bold text-white">
                {content.aboutTitle}
              </h2>
              <p className="text-xs text-neutral-300 leading-relaxed">
                {content.aboutBody}
              </p>
              <div className="pt-3 border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-500">
                <span>DEL HAFRİYAT</span>
                <button
                  type="button"
                  onClick={onNavigateAdmin}
                  className="text-neutral-400 hover:text-[#FACC15] underline cursor-pointer"
                >
                  Yönetici Girişi
                </button>
              </div>
            </section>
          </>
        )}

        {activeTab === 'services' && (
          <section className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-[#FACC15] uppercase mb-1">
                Kurumsal Çözümler
              </p>
              <h1 className="font-display text-3xl font-extrabold text-white">
                Hizmetlerimiz
              </h1>
            </div>
            {services.map((svc, idx) => (
              <article
                key={svc.id}
                className="bg-[#141414] border border-neutral-800 overflow-hidden"
              >
                <div className="aspect-[16/9] bg-black">
                  <SafeImage
                    src={svc.imageUrl}
                    alt={svc.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-2.5">
                  <p className="text-[11px] text-[#FACC15] font-mono tabular-nums">
                    {String(idx + 1).padStart(2, '0')} · {svc.scope}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {svc.title}
                  </h2>
                  <p className="text-sm text-neutral-300 leading-relaxed">
                    {svc.detail}
                  </p>
                  <button
                    type="button"
                    onClick={() => goTab('contact')}
                    className="w-full h-11 mt-2 bg-[#FACC15] text-[#0A0A0A] text-sm font-bold cursor-pointer"
                  >
                    Bu Hizmet İçin Teklif İste
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}

        {activeTab === 'fleet' && (
          <section className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-semibold text-[#FACC15] uppercase mb-1">
                  Aktif Envanter
                </p>
                <h1 className="font-display text-3xl font-extrabold text-white">
                  Makine Parkuru
                </h1>
              </div>
              <span className="font-display text-3xl font-extrabold text-[#FACC15] tabular-nums">
                {totalMachines}
              </span>
            </div>

            <div className="aspect-[16/9] border border-neutral-800 overflow-hidden">
              <SafeImage
                src={FLEET_IMAGE}
                alt="DEL HAFRİYAT makine parkuru"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-3">
              {machines.map((m) => (
                <div
                  key={m.id}
                  className="bg-[#141414] border border-neutral-800 p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-semibold text-white text-sm">{m.name}</h2>
                      <p className="text-xs text-neutral-400">
                        {m.category} · {m.status}
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-[#FACC15] tabular-nums shrink-0">
                      {m.count}x
                    </span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    {m.description}
                  </p>
                  <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-xs font-mono text-neutral-300 tabular-nums">
                    <span>{m.powerSpec}</span>
                    <span>{m.weightSpec}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'contact' && (
          <section className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#FACC15] uppercase mb-1">
                Doğrudan Erişim
              </p>
              <h1 className="font-display text-3xl font-extrabold text-white">
                İletişim ve Teklif
              </h1>
            </div>

            <div className="bg-[#141414] border border-neutral-800 divide-y divide-neutral-800">
              {content.contacts.map((c, idx) => (
                <a
                  key={`${c.name}-${idx}`}
                  href={toPhoneHref(c.phone)}
                  className="min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 active:bg-neutral-800"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{c.name}</p>
                    <p className="text-xs text-neutral-400">{c.role}</p>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#FACC15] tabular-nums flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" />
                    {c.phone}
                  </span>
                </a>
              ))}
              <a
                href={`mailto:${content.email}`}
                className="min-h-[54px] px-4 py-3 flex items-center justify-between gap-3"
              >
                <span className="text-xs text-neutral-400">E-posta</span>
                <span className="text-sm font-medium text-white flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#FACC15]" />
                  {content.email}
                </span>
              </a>
            </div>

            <div className="bg-[#141414] border border-neutral-800 p-4">
              <h2 className="font-display text-2xl font-bold text-white mb-4">
                Teklif Formu
              </h2>
              <ContactForm deviceType="mobile" variant="dark" />
            </div>
          </section>
        )}
      </main>

      {/* Thumb-Zone Fixed Bottom Navigation (62px + 52px header = 114px <= 13.5% of 844px) */}
      <nav
        aria-label="Mobil ana menü"
        className="fixed bottom-0 left-0 right-0 z-40 h-[62px] bg-[#0A0A0A]/95 backdrop-blur-md border-t border-neutral-800 grid grid-cols-4"
      >
        {(
          [
            { id: 'home', label: 'Ana Sayfa', icon: Home },
            { id: 'services', label: 'Hizmetler', icon: Building2 },
            { id: 'fleet', label: 'Parkur', icon: Truck },
            { id: 'contact', label: 'İletişim', icon: Send },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => goTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
                isActive ? 'text-[#FACC15]' : 'text-neutral-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quick Call Bottom Sheet */}
      {callSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Yetkili telefon rehberi"
          onClick={() => setCallSheetOpen(false)}
        >
          <div
            className="w-full bg-[#141414] border-t border-neutral-700 rounded-t-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-neutral-700 rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-white">
                Doğrudan Ara
              </h2>
              <button
                type="button"
                onClick={() => setCallSheetOpen(false)}
                aria-label="Arama penceresini kapat"
                className="w-10 h-10 flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="divide-y divide-neutral-800">
              {content.contacts.map((c, idx) => (
                <a
                  key={`${c.name}-sheet-${idx}`}
                  href={toPhoneHref(c.phone)}
                  className="min-h-[56px] py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{c.name}</p>
                    <p className="text-xs text-neutral-400">{c.role}</p>
                  </div>
                  <span className="bg-[#FACC15] text-[#0A0A0A] px-3.5 py-2 text-xs font-bold font-mono tabular-nums">
                    {c.phone}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      <GalleryLightbox
        items={filteredGallery}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(next) => setLightboxIndex(next)}
      />
    </div>
  );
}
