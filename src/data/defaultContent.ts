import type { GalleryItem, MachineItem, ServiceItem, SiteContent } from '../types/site';

export const HERO_IMAGE = '/src/assets/images/hero_excavator_site_1798560309694.jpg';
export const INFRASTRUCTURE_IMAGE = '/src/assets/images/service_infrastructure_1798560310101.jpg';
export const ENERGY_IMAGE = '/src/assets/images/service_energy_grid_1798560310876.jpg';
export const FOUNDATION_IMAGE = '/src/assets/images/service_foundation_dig_1798560310655.jpg';
export const DEMOLITION_IMAGE = '/src/assets/images/service_demolition_1798560312115.jpg';
export const FLEET_IMAGE = '/src/assets/images/fleet_heavy_lineup_1798560311142.jpg';

export const DEFAULT_SITE_CONTENT: SiteContent = {
  heroBadge: 'Tüm Türkiye Genelinde Aktif Operasyon',
  heroTitle: 'Güçlü Yapıların Ardındaki Görünmez Güç',
  heroSubtitle:
    'İnşaat, enerji ve altyapı sektörlerinde sıfır hata prensibi, modern makine parkuru ve sertifikalı uzman kadromuzla milimetrik hassasiyetle hafriyat çözümleri sunuyoruz.',
  heroCtaText: 'Proje Teklifi Al',
  aboutTitle: 'Her Projede Hassasiyet, Her Zeminde Ustalık',
  aboutBody:
    'Del Hafriyat; inşaat, enerji ve altyapı sektörlerinde modern makine parkuru ve deneyimli teknik kadrosuyla sıfır hata prensibini benimseyen kurumsal bir çözüm ortağıdır. Zorlu zemin koşullarında, riskli ve yüksek hassasiyet gerektiren projelerde uluslararası iş ve saha güvenliği protokolleriyle tüm Türkiye genelinde aktif operasyon yürütmekteyiz.',
  visionText:
    'Yüksek tonajlı ekskavatörler, sertifikalı operatörler ve planlı saha yönetimiyle her büyük ölçekli projeyi zamanında, eksiksiz ve tam güvenlik standartlarında teslim etmek.',
  companyFullName:
    'Del Hafriyat İnşaat Tarım Nakliye Turizm Gıda İthalat İhracat Sanayi ve Ticaret Ltd. Şti.',
  email: 'info@delharfiyat.com.tr',
  secondaryEmail: 'azizxd2134@gmail.com',
  address: 'Türkiye Geneli Aktif Operasyon · Merkez Ofis ve Makine Parkuru',
  workingHours: 'Pazartesi – Cumartesi · 07:30 – 19:00',
  regionCoverage: '81 İl · Aktif Saha Kapasitesi',
  statEquipmentCount: '30+',
  statStaffCount: '45+',
  statSafetyLabel: 'Sıfır Hata & İSG Standardı',
  contacts: [
    { name: 'Hatip DEL', role: 'Proje Yönetimi', phone: '0532 446 69 21' },
    { name: 'Cihan DEL', role: 'Operasyon Yönetimi', phone: '0506 144 75 17' },
    { name: 'Kasım DEL', role: 'Danışman', phone: '0507 053 50 47' },
    { name: 'Salih DEL', role: 'Müdür', phone: '0531 351 42 51' },
  ],
};

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'svc_infrastructure',
    title: 'Altyapı ve Çevre Düzenlemesi',
    shortDesc: 'Arıtma tesisleri, kanalizasyon, içme suyu ve drenaj hatları için planlı kazı ve çevre düzenlemesi.',
    detail:
      'Belediyeler, sanayi bölgeleri ve büyük yerleşim alanları için atık su arıtma tesisleri, kanalizasyon şebekeleri, içme suyu isale hatları ve yağmur suyu drenaj kanalları hassas kot kontrolüyle açılır ve çevre düzenlemesi eksiksiz tamamlanır.',
    scope: 'Arıtma tesisleri · Kanalizasyon · İçme suyu · Drenaj hatları',
    imageUrl: INFRASTRUCTURE_IMAGE,
    order: 1,
  },
  {
    id: 'svc_energy',
    title: 'Enerji İletim Hatları ve OSB',
    shortDesc: 'Trafo merkezi temelleri, pilon ayakları ve organize sanayi bölgesi projelerinde hassas kazı operasyonları.',
    detail:
      'Zorlu dağlık ve kayalık arazilerde yüksek gerilim enerji iletim hattı pilon ayakları, trafo merkezi temelleri ve OSB altyapı koridorları yüksek kırıcılı makinelerimiz ve uzman saha ekibimizle milimetrik toleranslarla hazırlanır.',
    scope: 'Trafo merkezleri · Pilon ayakları · OSB altyapısı',
    imageUrl: ENERGY_IMAGE,
    order: 2,
  },
  {
    id: 'svc_foundation',
    title: 'Büyük Ölçekli Temel Kazısı',
    shortDesc: 'Şehir hastaneleri, toplu konut projeleri ve sanayi fabrikaları için derin ve geniş ölçekli hafriyat.',
    detail:
      'Çok katlı kamu yapıları, şehir hastaneleri, toplu konut etapları ve büyük fabrika kompleksleri için kademeli şevleme, derin temel kazısı, dolgu-tesviye ve seri hafriyat nakliye operasyonları yüksek kapasiteli filomuzla yürütülür.',
    scope: 'Şehir hastaneleri · Toplu konut · Fabrika temelleri',
    imageUrl: FOUNDATION_IMAGE,
    order: 3,
  },
  {
    id: 'svc_demolition',
    title: 'Kontrollü Yıkım Yönetimi',
    shortDesc: 'Kamu binaları, karakollar ve endüstriyel yapıların güvenli, kontrollü yıkımı ve enkaz yönetimi.',
    detail:
      'Çevre yapıların ve saha güvenliğinin önceliklendirildiği kontrollü yıkım projelerinde hidrolik kırıcı ve toz bastırma sistemleriyle aşamalı yıkım yapılır; ayrıştırılan moloz ve enkaz yasal döküm sahalarına sevk edilir.',
    scope: 'Kamu binaları · Kontrollü yıkım · Enkaz kaldırma',
    imageUrl: DEMOLITION_IMAGE,
    order: 4,
  },
];

export const DEFAULT_MACHINES: MachineItem[] = [
  {
    id: 'mch_excavator_heavy',
    name: 'Paletli Ekskavatör (Ağır Sınıf)',
    category: 'Ekskavatör',
    count: 10,
    powerSpec: '260 – 380 HP',
    weightSpec: '30 – 50 Ton',
    status: 'Sahada',
    description: 'Büyük ölçekli temel kazısı, sert kaya kırımı ve derin altyapı kanalları için yüksek kazı gücüne sahip paletli ekskavatörler.',
    imageUrl: HERO_IMAGE,
    order: 1,
  },
  {
    id: 'mch_excavator_breaker',
    name: 'Hidrolik Kırıcılı Ekskavatör',
    category: 'Yıkım & Kırım',
    count: 6,
    powerSpec: '190 – 270 HP',
    weightSpec: '22 – 34 Ton',
    status: 'Aktif',
    description: 'Enerji hattı pilon temelleri, bazalt zemin kırımı ve kontrollü betonarme yıkım operasyonları için donatılmıştır.',
    imageUrl: DEMOLITION_IMAGE,
    order: 2,
  },
  {
    id: 'mch_loader',
    name: 'Lastikli Yükleyici (Loder)',
    category: 'Yükleyici',
    count: 5,
    powerSpec: '210 – 280 HP',
    weightSpec: '18 – 25 Ton',
    status: 'Sahada',
    description: 'Toplu malzeme yükleme, agrega stoklama, dolgu ve saha düzenleme işlerinde yüksek çevrim hızlı yükleyiciler.',
    imageUrl: FLEET_IMAGE,
    order: 3,
  },
  {
    id: 'mch_dump_truck',
    name: 'Ağır Hizmet Damperli Kamyon',
    category: 'Nakliye',
    count: 8,
    powerSpec: '420 – 480 HP',
    weightSpec: '26 m³ Kapasite',
    status: 'Sahada',
    description: 'Hafriyat, kazı toprağı, dolgu malzemesi ve enkazın şantiye ile döküm sahası arasında kesintisiz transferi.',
    imageUrl: FOUNDATION_IMAGE,
    order: 4,
  },
  {
    id: 'mch_grader',
    name: 'Greyder ve Silindir Ekibi',
    category: 'Tesviye',
    count: 4,
    powerSpec: '180 – 220 HP',
    weightSpec: '16 – 20 Ton',
    status: 'Aktif',
    description: 'OSB yolları, fabrika zeminleri ve altyapı güzergâhlarında hassas eğim, serme ve sıkıştırma ekipmanları.',
    imageUrl: INFRASTRUCTURE_IMAGE,
    order: 5,
  },
];

export const DEFAULT_GALLERY: GalleryItem[] = [
  {
    id: 'gal_01',
    title: 'Derin Temel Kazısı Operasyonu',
    category: 'Temel Kazısı',
    location: 'Şehir Hastanesi Şantiyesi',
    year: '2025',
    description: 'Çok kademeli iksa ve koordineli kamyon filosuyla yüksek hacimli temel hafriyatı.',
    imageUrl: FOUNDATION_IMAGE,
    order: 1,
  },
  {
    id: 'gal_02',
    title: 'Enerji İletim Hattı Pilon Temeli',
    category: 'Enerji & OSB',
    location: 'Yüksek Gerilim Güzergâhı',
    year: '2025',
    description: 'Sert kayalık zeminde pilon ayağı ve trafo merkezi temel hazırlığı.',
    imageUrl: ENERGY_IMAGE,
    order: 2,
  },
  {
    id: 'gal_03',
    title: 'Altyapı ve İçme Suyu Kanalı',
    category: 'Altyapı',
    location: 'Belediye Altyapı Etabı',
    year: '2024',
    description: 'Hassas kotlu kanalizasyon ve drenaj hattı açım çalışmaları.',
    imageUrl: INFRASTRUCTURE_IMAGE,
    order: 3,
  },
  {
    id: 'gal_04',
    title: 'Kontrollü Betonarme Yıkım',
    category: 'Yıkım',
    location: 'Kamu Binası Sahası',
    year: '2024',
    description: 'Toz bastırma sistemli, güvenlik bariyerli kontrollü yıkım ve enkaz yönetimi.',
    imageUrl: DEMOLITION_IMAGE,
    order: 4,
  },
  {
    id: 'gal_05',
    title: 'DEL HAFRİYAT Makine Parkuru',
    category: 'Makine Parkuru',
    location: 'Merkez Makine Parkı',
    year: '2025',
    description: '30+ modern iş makinesinden oluşan aktif saha ve lojistik filomuz.',
    imageUrl: FLEET_IMAGE,
    order: 5,
  },
  {
    id: 'gal_06',
    title: 'Gece Vardiyası Temel Hafriyatı',
    category: 'Temel Kazısı',
    location: 'Sanayi Kompleksi',
    year: '2025',
    description: 'Kesintisiz proje takvimi kapsamında gün batımı ve vardiya kazı çalışması.',
    imageUrl: HERO_IMAGE,
    order: 6,
  },
];
