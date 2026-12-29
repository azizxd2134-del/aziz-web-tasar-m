import { ArrowLeft, ShieldCheck, LogIn } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface AdminLoginProps {
  onBackHome: () => void;
}

export function AdminLogin({ onBackHome }: AdminLoginProps) {
  const { signInAdmin, authError, user, isAdmin, signOutAdmin } = useAuth();

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col">
      <header className="h-[68px] border-b border-neutral-800 px-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-300 hover:text-[#FACC15] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Siteye Dön
        </button>
        <span className="font-display text-xl font-extrabold tracking-tight">
          DEL <span className="text-[#FACC15]">HAFRİYAT</span>
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#141414] border border-neutral-800 p-8 md:p-10">
          <div className="w-12 h-12 bg-[#FACC15] text-[#0A0A0A] flex items-center justify-center mb-6">
            <ShieldCheck className="w-6 h-6" />
          </div>

          <h1 className="font-display text-4xl font-extrabold tracking-tight mb-3">
            Yönetici Paneli Girişi
          </h1>
          <p className="text-sm text-neutral-300 leading-relaxed mb-7">
            Bu alana yalnızca yetkili site sahibi erişebilir. Tüm oturum ve veritabanı
            işlemleri sunucu tarafında doğrulanır.
          </p>

          {user && !isAdmin && (
            <div className="mb-5 p-4 bg-red-950/70 border border-red-800 text-sm text-red-100 space-y-2">
              <p>
                <strong>{user.email}</strong> hesabı yönetici olarak yetkilendirilmemiş.
              </p>
              <button
                type="button"
                onClick={signOutAdmin}
                className="underline text-xs font-semibold cursor-pointer"
              >
                Çıkış yap ve farklı hesap seç
              </button>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="mb-5 p-4 bg-red-950/70 border border-red-800 text-sm text-red-100"
            >
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={signInAdmin}
            className="w-full h-12 bg-[#FACC15] text-[#0A0A0A] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#EAB308] transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Google ile Yönetici Girişi
          </button>

          <p className="mt-6 pt-5 border-t border-neutral-800 text-xs text-neutral-400 leading-relaxed">
            Yetkili hesap dışında hiçbir kullanıcı içerik değiştiremez, mesajları okuyamaz
            veya güvenlik kurallarını görüntüleyemez.
          </p>
        </div>
      </main>
    </div>
  );
}
