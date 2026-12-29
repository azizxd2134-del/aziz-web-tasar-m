import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Beklenmeyen bir hata oluştu.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Uygulama hatası yakalandı:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Bir sorun oluştu. Lütfen sayfayı yenileyin.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Bu işlem için yetkiniz bulunmuyor. Yetkili yönetici hesabıyla giriş yapın.';
      }
      return (
        <div className="min-h-screen bg-[#0A0A0A] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#141414] border border-neutral-800 p-8">
            <div className="inline-flex items-center justify-center w-11 h-11 bg-[#FACC15] text-[#0A0A0A] mb-5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight mb-3">
              İşlem Tamamlanamadı
            </h1>
            <p className="text-sm text-neutral-300 leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 bg-[#FACC15] text-[#0A0A0A] px-5 py-2.5 text-sm font-semibold hover:bg-[#EAB308] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
