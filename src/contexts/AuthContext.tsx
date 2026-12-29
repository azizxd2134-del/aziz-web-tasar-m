import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { ADMIN_EMAIL, auth, googleProvider, testConnection } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  signInAdmin: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  async function signInAdmin() {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user.email?.toLowerCase() || '';
      if (!result.user.emailVerified || email !== ADMIN_EMAIL.toLowerCase()) {
        await signOut(auth);
        setAuthError(
          'Bu panele yalnızca yetkili site sahibi hesabı erişebilir. Lütfen yetkili Google hesabıyla giriş yapınız.'
        );
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Giriş penceresi kapatıldı.');
      } else if (msg.includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setAuthError(
          `Bu alan adı (${host}) Firebase kimlik doğrulaması için henüz yetkilendirilmemiş. Firebase Console > Authentication > Settings > Authorized domains listesine "${host}" adresini ekleyin.`
        );
      } else {
        setAuthError('Google ile giriş sırasında bir hata oluştu. Lütfen tekrar deneyin.');
      }
    }
  }

  async function signOutAdmin() {
    setAuthError(null);
    await signOut(auth);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        authError,
        signInAdmin,
        signOutAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
