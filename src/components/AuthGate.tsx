'use client';

import { useEffect, useState } from 'react';
import {
  MsalProvider,
  useMsal,
  useIsAuthenticated,
} from '@azure/msal-react';
import {
  PublicClientApplication,
  InteractionStatus,
} from '@azure/msal-browser';
import { msalConfig, loginRequest } from '@/lib/msal-config';

let pca: PublicClientApplication | null = null;
function getPca(): PublicClientApplication {
  if (!pca) pca = new PublicClientApplication(msalConfig);
  return pca;
}

function LoginScreen() {
  const { instance } = useMsal();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await instance.loginRedirect(loginRequest);
    } catch (err: unknown) {
      setLoading(false);
      const msg = err instanceof Error ? err.message : String(err);
      const code = (err as { errorCode?: string })?.errorCode || '';
      setError(`${code}: ${msg}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c4a5e]">
      <div className="w-full max-w-sm space-y-6 px-6 text-center">
        <h1 className="text-2xl font-bold text-white tracking-wide">UNCS Cares Foundation</h1>
        <p className="text-sm text-white/50 uppercase tracking-widest">Internal Reports</p>
        <p className="text-sm text-white/40">
          Sign in with your UNCS Microsoft account to continue
        </p>
        {error && (
          <div className="text-sm text-red-300 bg-red-400/10 rounded-lg px-4 py-2 text-left break-words">
            {error}
          </div>
        )}
        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full py-3 bg-white hover:bg-gray-100 text-[#0c4a5e] font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-3"
        >
          <svg width="20" height="20" viewBox="0 0 21 21" fill="none">
            <rect x="1" y="1" width="9" height="9" fill="#F25022"/>
            <rect x="11" y="1" width="9" height="9" fill="#7FBA00"/>
            <rect x="1" y="11" width="9" height="9" fill="#00A4EF"/>
            <rect x="11" y="11" width="9" height="9" fill="#FFB900"/>
          </svg>
          {loading ? 'Redirecting to Microsoft...' : 'Sign in with Microsoft'}
        </button>
      </div>
    </div>
  );
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { inProgress } = useMsal();
  const isAuthenticated = useIsAuthenticated();

  if (inProgress !== InteractionStatus.None) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c4a5e]">
        <div className="text-white/30 text-sm animate-pulse">Authenticating...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return <>{children}</>;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState('');

  useEffect(() => {
    const instance = getPca();

    /* WHY: Auth code can arrive in the hash (#code=) for SPA response_mode=fragment
       OR in the query string (?code=) if Azure AD app has a "Web" redirect URI.
       Only clear stale MSAL state if we're NOT processing a redirect callback. */
    const hasAuthCode =
      window.location.hash.includes('code=') ||
      window.location.search.includes('code=');

    if (!hasAuthCode) {
      // Clear stale interaction state from previous failed attempts
      if (typeof sessionStorage !== 'undefined') {
        Object.keys(sessionStorage).forEach((key) => {
          if (key.includes('msal') && key.includes('interaction')) {
            sessionStorage.removeItem(key);
          }
        });
      }
    }

    instance
      .initialize()
      .then(() => instance.handleRedirectPromise())
      .then((response) => {
        if (response?.account) {
          instance.setActiveAccount(response.account);
        } else {
          // Check if we already have a cached account from a previous session
          const accounts = instance.getAllAccounts();
          if (accounts.length > 0) {
            instance.setActiveAccount(accounts[0]);
          }
        }
        setReady(true);
      })
      .catch((err) => {
        console.error('[MSAL init error]', err);
        setInitError(err?.message || 'Auth initialization failed');
        setReady(true);
      });
  }, []);

  if (!ready) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c4a5e]">
        <div className="text-white/30 text-sm animate-pulse">Loading...</div>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c4a5e]">
        <div className="w-full max-w-md px-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-white">Authentication Error</h1>
          <div className="text-sm text-red-300 bg-red-400/10 rounded-lg px-4 py-3 text-left break-words">
            {initError}
          </div>
          <button
            onClick={() => {
              // Nuclear clear and reload
              if (typeof sessionStorage !== 'undefined') {
                Object.keys(sessionStorage).forEach((key) => {
                  if (key.includes('msal')) sessionStorage.removeItem(key);
                });
              }
              window.location.href = window.location.pathname;
            }}
            className="px-6 py-2 bg-white text-[#0c4a5e] font-medium rounded-lg"
          >
            Clear Cache &amp; Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <MsalProvider instance={getPca()}>
      <AuthGate>{children}</AuthGate>
    </MsalProvider>
  );
}
