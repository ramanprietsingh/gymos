import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { BrandFooter } from './LegalModal.tsx';

interface PageNotFoundViewProps {
  onGoHome: () => void;
  actionLabel?: string;
}

export function PageNotFoundView({
  onGoHome,
  actionLabel = 'Back to GymOS',
}: PageNotFoundViewProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
          <div className="font-mono-tabular text-4xl font-bold text-slate-300 mb-2">404</div>
          <h1 className="font-display text-xl font-bold text-slate-900 mb-2">
            Page not found
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            The page you are looking for does not exist or may have been moved.
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{actionLabel}</span>
          </button>
        </div>
      </div>
      <BrandFooter />
    </div>
  );
}
