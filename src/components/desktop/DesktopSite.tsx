import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Mail,
  MapPin,
  Phone,
  Clock,
} from 'lucide-react';
import { FLEET_IMAGE, HERO_IMAGE } from '../../data/defaultContent';
import { useSiteData } from '../../contexts/SiteDataContext';
import type { ServiceItem } from '../../types/site';
import { toPhoneHref } from '../../utils/validation';
import { ContactForm } from '../ContactForm';
import { GalleryLightbox } from '../GalleryLightbox';
import { SafeImage } from '../SafeImage';

interface DesktopSiteProps {
  onNavigateAdmin: () => void;
}

export function DesktopSite({ onNavigateAdmin }: DesktopSiteProps) {
  const { content, services, machines, gallery } = useSiteData();
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('Tümü');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const categories = useMemo(() => {
    const unique = new Set(gallery.map((g) => g.category).filter(Boolean));
    return ['Tümü', ...Array.from(unique)];
  }, [gallery]);

  const filteredGallery = useMemo(() => {
    if (activeCategory === 'Tümü') return gallery;
    return gallery.filter((g) => g.category === activeCategory);
  }, [activeCategory, gallery]);

  const totalMachinesCount = useMemo(
    () => machines.reduce((acc, m) => acc + (Number(m.count) || 0), 0),
    [machines]
  );

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#0A0A0A]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-neutral-800">
        <div className="max-w-[1320px] mx-auto px-8 h-[72px] flex items-center justify-between gap-8">
          <a
            href="#ust"
            className="font-display text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            DEL <span className="text-[#FACC15]">HAFRİYAT</span>
          </a>

          <nav className="flex items-center gap-7 text-sm font-medium text-neutral-300">
            <a
              href="#hizmetler"
              className="hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              Hizmetler
            </a>
            <a
              href="#parkur"
              className="hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              Makine Parkuru
            </a>
            <a
              href="#galeri"
              className="hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              Galeri
            </a>
            <a
              href="#hakkimizda"
              className="hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              Hakkımızda
            </a>
          </nav>

          <a
            href="#iletisim"
            className="bg-[#FACC15] text-[#0A0A0A] px-5 py-2.5 text-sm font-bold hover:bg-[#EAB308] transition-colors whitespace-nowrap shrink-0"
          >
            Teklif Al
          </a>
        </div>
      </header>

      <main id="ust">
        {/* Hero Split */}
        <section className="relative bg-[#0A0A0A] text-white overflow-hidden">
          <div className="max-w-[1320px] mx-auto grid grid-cols-12 items-stretch min-h-[600px]">
            <div className="col-span-6 relative z-10 px-8 py-20 flex flex-col justify-center bg-[#0A0A0A]">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#FACC15] uppercase mb-5">
                {content.heroBadge}
              </p>
              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[1.02] mb-6"
                style={{ fontSize: 'clamp(3rem, 4.8vw, 4.4rem)' }}
              >
                {content.heroTitle}
              </h1>
              <p className="text-base text-neutral-300 leading-relaxed max-w-lg mb-9">
                {content.heroSubtitle}
              </p>
              <div className="flex items-center gap-6">
                <a
                  href="#iletisim"
                  className="inline-flex items-center gap-2 bg-[#FACC15] text-[#0A0A0A] px-7 py-3.5 text-sm font-bold hover:bg-[#EAB308] transition-colors whitespace-nowrap shrink-0"
                >
                  {content.heroCtaText}
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#parkur"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#FACC15] border-b border-neutral-600 hover:border-[#FACC15] pb-1 transition-colors whitespace-nowrap shrink-0"
                >
                  Makine Parkuru
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="col-span-6 relative min-h-[600px] overflow-hidden">
              <SafeImage
                src={HERO_IMAGE}
                alt="DEL HAFRİYAT ağır sınıf ekskavatör ve temel kazısı operasyonu"
                className="absolute inset-0 w-full h-full object-cover object-right"
              />
              {/* Seamless obsidian transition hiding the image left-third seam */}
              <div
                className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A] via-[#0A0A0A]/40 to-transparent"
                aria-hidden="true"
              />
              <div
                className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0A0A0A]/80 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute bottom-8 right-8 text-right">
                <p className="font-mono text-xs text-neutral-200 tracking-wide">
                  Temel Kazısı · Enerji · Altyapı · Yıkım
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Full-Width Structural Metrics Strip */}
        <section className="bg-[#FACC15] text-[#0A0A0A] border-y border-[#EAB308]">
          <div className="max-w-[1320px] mx-auto px-8 py-7 grid grid-cols-4 gap-8 divide-x divide-[#0A0A0A]/20">
            <div className="pr-4">
              <p className="font-display text-4xl font-extrabold tabular-nums leading-none mb-1.5">
                {content.statEquipmentCount}
              </p>
              <p className="text-xs font-semibold tracking-wide text-[#0A0A0A]/85">
                Modern İş Makinesi ve Ekipman
              </p>
            </div>
            <div className="pl-8 pr-4">
              <p className="font-display text-4xl font-extrabold tabular-nums leading-none mb-1.5">
                {content.statStaffCount}
              </p>
              <p className="text-xs font-semibold tracking-wide text-[#0A0A0A]/85">
                Sertifikalı Operatör ve Teknik Kadro
              </p>
            </div>
            <div className="pl-8 pr-4">
              <p className="font-display text-4xl font-extrabold tabular-nums leading-none mb-1.5">
                81 İl
              </p>
              <p className="text-xs font-semibold tracking-wide text-[#0A0A0A]/85">
                Türkiye Geneli Aktif Saha Operasyonu
              </p>
            </div>
            <div className="pl-8">
              <p className="font-display text-3xl font-extrabold leading-none mb-2">
                Sıfır Hata
              </p>
              <p className="text-xs font-semibold tracking-wide text-[#0A0A0A]/85">
                Uluslararası İş ve Saha Güvenliği
              </p>
            </div>
          </div>
        </section>

        {/* Services — Asymmetric Editorial Bento on Crisp White */}
        <section id="hizmetler" className="bg-white text-[#0A0A0A] py-24">
          <div className="max-w-[1320px] mx-auto px-8">
            <div className="flex items-end justify-between gap-8 pb-10 border-b border-neutral-200 mb-12">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-[0.12em] text-neutral-500 uppercase mb-3">
                  Uzmanlık Alanlarımız
                </p>
                <h2 className="font-display text-5xl font-extrabold tracking-tight text-[#0A0A0A]">
                  Kurumsal Hafriyat ve Mühendislik Hizmetleri
                </h2>
              </div>
              <p className="text-sm text-neutral-600 max-w-sm leading-relaxed">
                Altyapıdan yüksek gerilim pilon temellerine, büyük ölçekli temel kazısından
                kontrollü yıkıma kadar uçtan uca saha çözümleri.
              </p>
            </div>

            <div className="grid grid-cols-12 gap-6">
              {services.map((service, idx) => {
                const isWide = idx === 0 || idx === 3;
                return (
                  <article
                    key={service.id}
                    className={`${
                      isWide ? 'col-span-7' : 'col-span-5'
                    } group border border-neutral-200 bg-[#F9F9F8] hover:border-[#0A0A0A] transition-colors flex flex-col`}
                  >
                    <div className="h-[300px] overflow-hidden bg-[#141414]">
                      <SafeImage
                        src={service.imageUrl}
                        alt={service.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-7 flex flex-col flex-1">
                      <div className="flex items-center gap-2 text-xs text-neutral-500 font-medium mb-2.5">
                        <span className="font-mono text-[#0A0A0A] font-semibold tabular-nums">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{service.scope}</span>
                      </div>
                      <h3 className="font-display text-3xl font-bold text-[#0A0A0A] mb-3">
                        {service.title}
                      </h3>
                      <p className="text-sm text-neutral-600 leading-relaxed mb-6 flex-1">
                        {service.shortDesc}
                      </p>
                      <div className="pt-4 border-t border-neutral-200 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setSelectedService(service)}
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0A0A0A] hover:text-[#B45309] transition-colors cursor-pointer"
                        >
                          Teknik Detayları İncele
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Machine Fleet — Deep Obsidian Architectural Showcase + Clean Spec Table */}
        <section id="parkur" className="bg-[#0A0A0A] text-white py-24">
          <div className="max-w-[1320px] mx-auto px-8">
            <div className="grid grid-cols-12 gap-10 items-end mb-12">
              <div className="col-span-7">
                <p className="text-xs font-semibold tracking-[0.12em] text-[#FACC15] uppercase mb-3">
                  Makine Parkuru
                </p>
                <h2 className="font-display text-5xl font-extrabold tracking-tight text-white">
                  Zorlu Zeminlere Hazır Yüksek Kapasiteli Filo
                </h2>
              </div>
              <div className="col-span-5 text-right">
                <p className="text-sm text-neutral-400 mb-1">Kayıtlı Toplam Envanter</p>
                <p className="font-display text-5xl font-extrabold text-[#FACC15] tabular-nums">
                  {totalMachinesCount} Adet
                </p>
              </div>
            </div>

            <div className="relative aspect-[21/9] mb-12 overflow-hidden border border-neutral-800 bg-[#141414]">
              <SafeImage
                src={FLEET_IMAGE}
                alt="DEL HAFRİYAT modern iş makineleri filosu"
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/80 via-transparent to-transparent"
                aria-hidden="true"
              />
              <div className="absolute bottom-6 left-7 right-7 flex items-end justify-between gap-4">
                <p className="text-sm text-neutral-200 max-w-xl">
                  Düzenli periyodik bakımdan geçen yüksek teknolojili makinelerimiz tüm Türkiye
                  genelinde hızlı sevkiyat ve kesintisiz saha desteğiyle görev alır.
                </p>
                <a
                  href="#iletisim"
                  className="bg-[#FACC15] text-[#0A0A0A] px-5 py-2.5 text-sm font-bold hover:bg-[#EAB308] transition-colors whitespace-nowrap shrink-0"
                >
                  Kiralama & Teklif Sor
                </a>
              </div>
            </div>

            <div className="overflow-x-auto border border-neutral-800">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#141414] border-b border-neutral-800 text-xs font-semibold tracking-wide text-neutral-400">
                    <th className="py-4 px-5">Makine / Ekipman</th>
                    <th className="py-4 px-5">Sınıf</th>
                    <th className="py-4 px-5">Güç</th>
                    <th className="py-4 px-5">Kapasite / Ağırlık</th>
                    <th className="py-4 px-5 text-right">Adet</th>
                    <th className="py-4 px-5 text-right">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {machines.map((m) => (
                    <tr
                      key={m.id}
                      className="hover:bg-[#141414] transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="font-semibold text-white text-sm">{m.name}</div>
                        <div className="text-xs text-neutral-400 mt-0.5 max-w-md">
                          {m.description}
                        </div>
                      </td>
                      <td className="py-4 px-5 text-sm text-neutral-300 whitespace-nowrap">
                        {m.category}
                      </td>
                      <td className="py-4 px-5 font-mono text-xs text-neutral-200 tabular-nums whitespace-nowrap">
                        {m.powerSpec}
                      </td>
                      <td className="py-4 px-5 font-mono text-xs text-neutral-200 tabular-nums whitespace-nowrap">
                        {m.weightSpec}
                      </td>
                      <td className="py-4 px-5 font-mono text-sm font-semibold text-[#FACC15] tabular-nums text-right whitespace-nowrap">
                        {m.count}
                      </td>
                      <td className="py-4 px-5 text-right text-xs font-semibold whitespace-nowrap">
                        <span
                          className={
                            m.status === 'Sahada'
                              ? 'text-[#FACC15]'
                              : m.status === 'Aktif'
                              ? 'text-white'
                              : 'text-neutral-400'
                          }
                        >
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Photo Gallery — Filterable Concrete Section */}
        <section id="galeri" className="bg-[#F4F4F2] text-[#0A0A0A] py-24">
          <div className="max-w-[1320px] mx-auto px-8">
            <div className="flex items-end justify-between gap-8 mb-10">
              <div>
                <p className="text-xs font-semibold tracking-[0.12em] text-neutral-500 uppercase mb-3">
                  Saha Operasyonları
                </p>
                <h2 className="font-display text-5xl font-extrabold tracking-tight text-[#0A0A0A]">
                  Fotoğraf Galerisi
                </h2>
              </div>

              <div className="flex items-center gap-1 p-1 bg-neutral-200/80 border border-neutral-300">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeCategory === cat
                        ? 'bg-[#0A0A0A] text-[#FACC15]'
                        : 'text-neutral-700 hover:text-[#0A0A0A]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredGallery.length === 0 ? (
              <div className="py-16 text-center bg-white border border-neutral-200 text-neutral-500 text-sm">
                Bu kategoride henüz fotoğraf bulunmuyor.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-6">
                {filteredGallery.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="group text-left bg-white border border-neutral-200 hover:border-[#0A0A0A] transition-colors overflow-hidden cursor-pointer flex flex-col"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#141414]">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <p className="text-xs text-neutral-500 mb-1.5">
                        {item.category}
                        {item.location ? ` · ${item.location}` : ''}
                        {item.year ? ` · ${item.year}` : ''}
                      </p>
                      <h3 className="font-display text-2xl font-bold text-[#0A0A0A] leading-snug">
                        {item.title}
                      </h3>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* About & Corporate Vision */}
        <section id="hakkimizda" className="bg-white text-[#0A0A0A] py-24 border-t border-neutral-200">
          <div className="max-w-[1320px] mx-auto px-8 grid grid-cols-12 gap-12 items-start">
            <div className="col-span-7">
              <p className="text-xs font-semibold tracking-[0.12em] text-neutral-500 uppercase mb-3">
                Hakkımızda
              </p>
              <h2 className="font-display text-5xl font-extrabold tracking-tight text-[#0A0A0A] mb-6">
                {content.aboutTitle}
              </h2>
              <p className="text-base text-neutral-700 leading-relaxed mb-6 max-w-2xl">
                {content.aboutBody}
              </p>
              <p className="text-sm text-neutral-600 leading-relaxed max-w-2xl pt-6 border-t border-neutral-200">
                {content.visionText}
              </p>
            </div>

            <div className="col-span-5 bg-[#0A0A0A] text-white p-8">
              <p className="text-xs font-semibold tracking-[0.12em] text-[#FACC15] uppercase mb-5">
                Kurumsal Yetkili Rehberi
              </p>
              <div className="divide-y divide-neutral-800">
                {content.contacts.map((person, i) => (
                  <div
                    key={`${person.name}-${i}`}
                    className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-semibold text-white text-sm">{person.name}</p>
                      <p className="text-xs text-neutral-400">{person.role}</p>
                    </div>
                    <a
                      href={toPhoneHref(person.phone)}
                      className="inline-flex items-center gap-2 font-mono text-sm font-semibold text-[#FACC15] hover:underline tabular-nums whitespace-nowrap"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {person.phone}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Contact & Lead Capture Split */}
        <section id="iletisim" className="bg-[#0A0A0A] text-white py-24">
          <div className="max-w-[1320px] mx-auto px-8 grid grid-cols-12 gap-12">
            <div className="col-span-5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold tracking-[0.12em] text-[#FACC15] uppercase mb-3">
                  İletişim & Teklif
                </p>
                <h2 className="font-display text-5xl font-extrabold tracking-tight text-white mb-5">
                  Projeniz İçin Hızlı Keşif ve Teklif Alın
                </h2>
                <p className="text-sm text-neutral-300 leading-relaxed mb-10">
                  Şantiye detaylarını paylaşın; proje yönetim ekibimiz teknik değerlendirme ve
                  makine planlaması ile size dönüş yapsın.
                </p>

                <div className="space-y-5 text-sm">
                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 text-[#FACC15] mt-1 shrink-0" />
                    <div>
                      <p className="text-neutral-400 text-xs mb-0.5">Kurumsal E-posta</p>
                      <a
                        href={`mailto:${content.email}`}
                        className="font-medium text-white hover:text-[#FACC15]"
                      >
                        {content.email}
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#FACC15] mt-1 shrink-0" />
                    <div>
                      <p className="text-neutral-400 text-xs mb-0.5">Operasyon Alanı</p>
                      <p className="font-medium text-white">{content.address}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#FACC15] mt-1 shrink-0" />
                    <div>
                      <p className="text-neutral-400 text-xs mb-0.5">Çalışma Saatleri</p>
                      <p className="font-medium text-white">{content.workingHours}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-span-7 bg-[#141414] border border-neutral-800 p-8">
              <ContactForm deviceType="desktop" variant="dark" />
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Industrial Footer */}
      <footer className="bg-[#050505] text-neutral-400 border-t border-neutral-900 py-10">
        <div className="max-w-[1320px] mx-auto px-8 flex items-center justify-between gap-8">
          <div>
            <p className="font-display text-xl font-bold text-white mb-1">
              DEL <span className="text-[#FACC15]">HAFRİYAT</span>
            </p>
            <p className="text-xs max-w-md">{content.companyFullName}</p>
          </div>

          <div className="flex items-center gap-6 text-xs">
            <a href="#hizmetler" className="hover:text-white transition-colors">
              Hizmetler
            </a>
            <a href="#parkur" className="hover:text-white transition-colors">
              Parkur
            </a>
            <a href="#galeri" className="hover:text-white transition-colors">
              Galeri
            </a>
            <a href="#iletisim" className="hover:text-white transition-colors">
              İletişim
            </a>
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="text-neutral-500 hover:text-[#FACC15] transition-colors cursor-pointer"
            >
              Yönetici Girişi
            </button>
          </div>
        </div>
      </footer>

      {/* Service Detail Modal */}
      {selectedService && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-6"
          role="dialog"
          aria-modal="true"
          aria-label={selectedService.title}
          onClick={() => setSelectedService(null)}
        >
          <div
            className="max-w-2xl w-full bg-white text-[#0A0A0A] border border-neutral-300 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[16/9] bg-[#141414]">
              <SafeImage
                src={selectedService.imageUrl}
                alt={selectedService.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-8">
              <p className="text-xs text-neutral-500 mb-2">{selectedService.scope}</p>
              <h3 className="font-display text-4xl font-extrabold mb-4">
                {selectedService.title}
              </h3>
              <p className="text-sm text-neutral-700 leading-relaxed mb-7">
                {selectedService.detail}
              </p>
              <div className="flex items-center justify-between gap-4">
                <a
                  href="#iletisim"
                  onClick={() => setSelectedService(null)}
                  className="bg-[#FACC15] text-[#0A0A0A] px-6 py-3 text-sm font-bold hover:bg-[#EAB308] transition-colors"
                >
                  Bu Hizmet İçin Teklif Al
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="px-5 py-3 text-sm font-semibold text-neutral-600 hover:text-[#0A0A0A] cursor-pointer"
                >
                  Kapat
                </button>
              </div>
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
