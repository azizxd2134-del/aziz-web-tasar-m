import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SiteDataProvider } from './contexts/SiteDataContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DesktopSite } from './components/desktop/DesktopSite';
import { MobileSite } from './components/mobile/MobileSite';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminDashboard } from './components/admin/AdminDashboard';

function useIsMobile(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < breakpoint : false
  );

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [breakpoint]);

  return isMobile;
}

function AppRouter() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const isMobile = useIsMobile(768);
  const { authReady, isAdmin } = useAuth();

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function navigate(nextPath: string) {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
      window.scrollTo({ top: 0 });
    }
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if (!authReady) {
      return (
        <div className="min-h-screen bg-[#0A0A0A] text-white flex items-center justify-center p-6">
          <p className="text-sm text-neutral-400">Oturum doğrulanıyor...</p>
        </div>
      );
    }
    return isAdmin ? (
      <AdminDashboard onBackHome={() => navigate('/')} />
    ) : (
      <AdminLogin onBackHome={() => navigate('/')} />
    );
  }

  return isMobile ? (
    <MobileSite onNavigateAdmin={() => navigate('/admin')} />
  ) : (
    <DesktopSite onNavigateAdmin={() => navigate('/admin')} />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SiteDataProvider>
          <AppRouter />
        </SiteDataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
