import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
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
          <div className="min-w-0">
            <h1 className="font-display text-base font-bold text-white leading-tight">
              GymOS Internal Console
            </h1>
            <p className="text-xs text-slate-400">Authorized platform owners only</p>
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
          className="w-full h-11 px-4 rounded-lg bg-white hover:bg-slate-100 disabled:bg-slate-300 text-slate-900 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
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
