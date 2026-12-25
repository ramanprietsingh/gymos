import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { BrandFooter } from './LegalModal.tsx';

interface AccessDeniedViewProps {
  attemptedPath: string;
  onReturnToAuthorized: () => void;
}

export function AccessDeniedView({
  attemptedPath,
  onReturnToAuthorized,
}: AccessDeniedViewProps) {
  const { trustedUser, logout, locale } = useAuth();
  const t = TRANSLATIONS[locale];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8">
          <div className="w-10 h-10 rounded-lg bg-red-50 text-red-700 flex items-center justify-center mb-4">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900 mb-2">
            {t.accessDeniedTitle}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            {t.accessDeniedDesc}
          </p>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 font-mono mb-6 space-y-1">
            <div>Route: {attemptedPath}</div>
            <div>Verified Role: {trustedUser?.portalRole || 'UNAUTHENTICATED'}</div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onReturnToAuthorized}
              className="h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {t.backToAuthorizedPortal}
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="h-10 px-4 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors cursor-pointer"
            >
              {t.signOut}
            </button>
          </div>
        </div>
      </div>
      <BrandFooter />
    </div>
  );
}
