import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export function SuperAdminLoginView() {
  const { signInWithGoogle, sessionError } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setLocalError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Sign-in was cancelled or failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const errorMessage = localError || sessionError;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-white rounded-lg p-1.5 shrink-0">
            <img
              src="/assets/aistudio/logo_635a9338.png"
              alt="Akaal Innovations"
              className="h-7 w-auto object-contain"
            />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-white leading-tight">
              GymOS Super Admin
            </h1>
            <p className="text-xs text-slate-400">Internal Platform Console</p>
          </div>
        </div>

        <div className="mb-5 p-3 rounded-lg bg-slate-800/70 border border-slate-700/80 flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
          <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <span>Sign in with your verified Akaal Innovations owner account to access platform controls.</span>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-lg bg-red-950/70 border border-red-800/80 text-xs text-red-200 leading-relaxed"
          >
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          disabled={signingIn}
          onClick={() => void handleGoogleSignIn()}
          className="w-full h-10 px-4 rounded-lg bg-white hover:bg-slate-100 disabled:bg-slate-300 text-slate-900 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>{signingIn ? 'Verifying account...' : 'Continue with Google'}</span>
        </button>

        <div className="mt-5 pt-4 border-t border-slate-800 text-center">
          <a
            href="/"
            className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            Go to GymOS customer portal
          </a>
        </div>
      </div>

      <p className="mt-6 text-[11px] text-slate-500">
        © 2026 Akaal Innovations India Pvt. Ltd.
      </p>
    </div>
  );
}
