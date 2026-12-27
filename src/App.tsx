import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LoginView } from './components/LoginView.tsx';
import { OnboardingView } from './components/OnboardingView.tsx';
import { AccessDeniedView } from './components/AccessDeniedView.tsx';
import { PageNotFoundView } from './components/PageNotFoundView.tsx';
import { GymAdminPortal } from './components/portals/GymAdminPortal.tsx';

const CHUNK_RELOAD_KEY = 'gymos_chunk_reload_once';

function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await importer();
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      }
      return mod;
    } catch (firstErr) {
      // Transient retry (handles brief dev-server restarts or dropped mobile connections)
      await new Promise((resolve) => setTimeout(resolve, 250));
      try {
        const mod = await importer();
        if (typeof window !== 'undefined') {
          window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
        }
        return mod;
      } catch (secondErr) {
        const msg = secondErr instanceof Error ? secondErr.message : String(secondErr);
        const isChunkError =
          /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk/i.test(
            msg
          );
        if (
          isChunkError &&
          typeof window !== 'undefined' &&
          window.sessionStorage.getItem(CHUNK_RELOAD_KEY) !== '1'
        ) {
          window.sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
          window.location.reload();
          // Keep Suspense pending while browser reloads
          return new Promise<{ default: T }>(() => {});
        }
        throw firstErr instanceof Error ? secondErr : firstErr;
      }
    }
  });
}

// Code-split Super Admin views so end-user bundles on '/' never load admin console UI
const SuperAdminPortal = lazyWithRetry(() =>
  import('./components/portals/SuperAdminPortal.tsx').then((m) => ({
    default: m.SuperAdminPortal,
  }))
);
const SuperAdminLoginView = lazyWithRetry(() =>
  import('./components/SuperAdminLoginView.tsx').then((m) => ({
    default: m.SuperAdminLoginView,
  }))
);

function normalizePath(pathname: string): string {
  const lower = pathname.toLowerCase();
  if (lower === '/superadmin' || lower.startsWith('/superadmin/')) return '/superadmin';
  if (lower === '/super-admin' || lower.startsWith('/super-admin/')) return '/superadmin';
  if (lower.startsWith('/gym-admin')) return '/gym-admin';
  if (lower.startsWith('/admin')) return '/admin';
  if (lower.startsWith('/onboarding')) return '/onboarding';
  if (lower.startsWith('/portal')) return '/portal';
  if (lower.startsWith('/login')) return '/login';
  return '/';
}

function RouteFallback() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-xl px-6 py-5 text-sm text-slate-600">
        Loading workspace...
      </div>
    </div>
  );
}

function GymOSRouter() {
  const { authReady, sessionLoading, sessionError, firebaseUser, trustedUser } = useAuth();
  const [route, setRoute] = useState<{ path: string; preview: boolean }>(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      path: normalizePath(window.location.pathname),
      preview: params.get('preview') === '1',
    };
  });

  const navigate = useCallback((toPath: string, preview = false) => {
    const clean = normalizePath(toPath);
    const nextUrl = preview ? `${clean}?preview=1` : clean;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    setRoute({ path: clean, preview });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      setRoute({
        path: normalizePath(window.location.pathname),
        preview: params.get('preview') === '1',
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // End-user automatic redirection after verified sign-in.
  // SUPER_ADMIN is intentionally NEVER redirected from '/' or '/login' to '/superadmin'
  // so the platform console stays strictly on its own dedicated '/superadmin' link.
  useEffect(() => {
    if (!authReady || sessionLoading || !trustedUser) return;
    if (route.path === '/' || route.path === '/login') {
      if (trustedUser.portalRole === 'GYM_ADMIN') {
        navigate('/admin', false);
      } else if (trustedUser.portalRole === 'UNBOARDED') {
        navigate('/onboarding', false);
      }
    }
  }, [authReady, sessionLoading, trustedUser, route.path, navigate]);

  if (!authReady || (firebaseUser && sessionLoading)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-5 text-sm text-slate-600">
          Verifying GymOS identity and portal permissions...
        </div>
      </div>
    );
  }

  // Unauthenticated state
  if (!firebaseUser || !trustedUser) {
    if (route.path === '/superadmin') {
      return (
        <Suspense fallback={<RouteFallback />}>
          <SuperAdminLoginView />
        </Suspense>
      );
    }
    if (route.preview && !(firebaseUser && sessionError)) {
      return (
        <GymAdminPortal
          isPreviewMode={true}
          onOpenLogin={() => navigate('/portal', false)}
        />
      );
    }
    return <LoginView />;
  }

  // Dedicated '/superadmin' route — isolated completely from end-user pages
  if (route.path === '/superadmin') {
    if (trustedUser.portalRole === 'SUPER_ADMIN') {
      return (
        <Suspense fallback={<RouteFallback />}>
          <SuperAdminPortal
            onSwitchToPreview={() => navigate('/admin', true)}
            onViewPortal={() => navigate('/', false)}
          />
        </Suspense>
      );
    }

    // End users (GYM_ADMIN / UNBOARDED) receive a neutral 404 with zero admin disclosure
    const fallbackPath = trustedUser.portalRole === 'GYM_ADMIN' ? '/admin' : '/onboarding';
    return (
      <PageNotFoundView
        onGoHome={() => navigate(fallbackPath, false)}
        actionLabel={
          trustedUser.portalRole === 'GYM_ADMIN'
            ? 'Back to Gym Workspace'
            : 'Back to Onboarding'
        }
      />
    );
  }

  if (route.path === '/portal') {
    const consolePath =
      trustedUser.portalRole === 'SUPER_ADMIN'
        ? '/superadmin'
        : trustedUser.portalRole === 'GYM_ADMIN'
        ? '/admin'
        : trustedUser.portalRole === 'UNBOARDED'
        ? '/onboarding'
        : null;
    return (
      <LoginView
        onReturnToConsole={consolePath ? () => navigate(consolePath, false) : undefined}
      />
    );
  }

  // Unboarded user routing
  if (trustedUser.portalRole === 'UNBOARDED') {
    if ((route.path === '/admin' && !route.preview) || route.path === '/gym-admin') {
      return (
        <AccessDeniedView
          attemptedPath={route.path}
          onReturnToAuthorized={() => navigate('/onboarding', false)}
        />
      );
    }
    if (route.path === '/admin' && route.preview) {
      return (
        <GymAdminPortal
          isPreviewMode={true}
          onExitPreview={() => navigate('/onboarding', false)}
        />
      );
    }
    return <OnboardingView />;
  }

  // Super Admin on end-user routes:
  // - '/admin?preview=1' opens safe read-only preview sandbox
  // - '/' and '/login' show the exact public customer login page with no admin links
  // - live '/admin', '/gym-admin', '/onboarding' remain isolated
  if (trustedUser.portalRole === 'SUPER_ADMIN') {
    if ((route.path === '/admin' || route.path === '/gym-admin') && route.preview) {
      return (
        <GymAdminPortal
          isPreviewMode={true}
          onExitPreview={() => navigate('/superadmin', false)}
        />
      );
    }

    if (route.path === '/admin' || route.path === '/gym-admin' || route.path === '/onboarding') {
      return (
        <AccessDeniedView
          attemptedPath={route.path}
          onReturnToAuthorized={() => navigate('/', false)}
        />
      );
    }

    return <LoginView onReturnToConsole={() => navigate('/superadmin', false)} />;
  }

  // Gym Admin Portal (/admin or /gym-admin)
  if (trustedUser.portalRole === 'GYM_ADMIN') {
    if (route.path === '/onboarding') {
      return (
        <AccessDeniedView
          attemptedPath={route.path}
          onReturnToAuthorized={() => navigate('/admin', false)}
        />
      );
    }

    return <GymAdminPortal isPreviewMode={false} />;
  }

  return <LoginView />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <GymOSRouter />
      </AuthProvider>
    </ErrorBoundary>
  );
}
