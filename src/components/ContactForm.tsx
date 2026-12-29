import { useState, type FormEvent } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { contactFormSchema } from '../utils/validation';

interface ContactFormProps {
  deviceType: 'desktop' | 'mobile';
  variant?: 'light' | 'dark';
}

export function ContactForm({ deviceType, variant = 'light' }: ContactFormProps) {
  const { services, submitCustomerMessage } = useSiteData();
  const [senderName, setSenderName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [serviceType, setServiceType] = useState(
    services[0]?.title || 'Genel Teklif Talebi'
  );
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isDark = variant === 'dark';
  const labelClass = isDark
    ? 'block text-xs font-semibold tracking-wide text-neutral-300 mb-1.5'
    : 'block text-xs font-semibold tracking-wide text-neutral-700 mb-1.5';
  const inputClass = isDark
    ? 'w-full bg-[#161616] border border-neutral-700 text-white placeholder:text-neutral-500 px-3.5 py-3 text-sm focus:outline-none focus:border-[#FACC15] transition-colors'
    : 'w-full bg-white border border-neutral-300 text-[#0A0A0A] placeholder:text-neutral-400 px-3.5 py-3 text-sm focus:outline-none focus:border-[#0A0A0A] transition-colors';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = contactFormSchema.safeParse({
      senderName,
      phone,
      email,
      serviceType,
      message,
      website,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Lütfen form alanlarını kontrol ediniz.');
      return;
    }

    setSubmitting(true);
    try {
      await submitCustomerMessage({
        senderName: parsed.data.senderName,
        phone: parsed.data.phone,
        email: parsed.data.email,
        serviceType: parsed.data.serviceType,
        message: parsed.data.message,
        website: parsed.data.website,
        deviceType,
      });
      setSubmitted(true);
      setSenderName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Mesajınız gönderilemedi. Lütfen tekrar deneyin.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div
        className={`p-8 border ${
          isDark
            ? 'bg-[#141414] border-[#FACC15]/60 text-white'
            : 'bg-[#F4F4F2] border-[#0A0A0A] text-[#0A0A0A]'
        }`}
      >
        <CheckCircle2 className="w-8 h-8 text-[#EAB308] mb-4" />
        <h3 className="font-display text-2xl font-bold mb-2">
          Talebiniz Başarıyla Alındı
        </h3>
        <p className={`text-sm leading-relaxed mb-5 ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>
          Proje yönetim ekibimiz en kısa sürede paylaştığınız telefon numarasından sizinle
          iletişime geçecektir.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="px-5 py-2.5 text-sm font-semibold bg-[#FACC15] text-[#0A0A0A] hover:bg-[#EAB308] transition-colors cursor-pointer"
        >
          Yeni Mesaj Gönder
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Hidden honeypot field for spam bots */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor={`website-${deviceType}`}>Web sitesi</label>
        <input
          id={`website-${deviceType}`}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`name-${deviceType}`} className={labelClass}>
            Ad Soyad *
          </label>
          <input
            id={`name-${deviceType}`}
            type="text"
            required
            maxLength={100}
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder="Örn. Ahmet Demir"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor={`phone-${deviceType}`} className={labelClass}>
            Telefon Numarası *
          </label>
          <input
            id={`phone-${deviceType}`}
            type="tel"
            required
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="05XX XXX XX XX"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`email-${deviceType}`} className={labelClass}>
            E-posta (Opsiyonel)
          </label>
          <input
            id={`email-${deviceType}`}
            type="email"
            maxLength={120}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ornek@firma.com"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor={`service-${deviceType}`} className={labelClass}>
            Hizmet Alanı
          </label>
          <select
            id={`service-${deviceType}`}
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value)}
            className={inputClass}
          >
            {services.map((svc) => (
              <option key={svc.id} value={svc.title}>
                {svc.title}
              </option>
            ))}
            <option value="Genel Teklif Talebi">Genel Teklif Talebi</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor={`msg-${deviceType}`} className={labelClass}>
          Proje Detayı / Mesajınız *
        </label>
        <textarea
          id={`msg-${deviceType}`}
          required
          rows={4}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Şantiye konumu, yaklaşık iş kapsamı ve zaman planını paylaşabilirsiniz."
          className={`${inputClass} resize-y`}
        />
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 text-sm font-medium bg-red-950/90 text-red-100 border border-red-800"
        >
          {errorMsg}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FACC15] text-[#0A0A0A] px-7 py-3.5 text-sm font-bold tracking-wide hover:bg-[#EAB308] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
      >
        <Send className="w-4 h-4" />
        {submitting ? 'Gönderiliyor...' : 'Teklif Talebi Gönder'}
      </button>
    </form>
  );
}
