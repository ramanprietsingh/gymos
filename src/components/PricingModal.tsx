import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, Eye, X } from 'lucide-react';

export interface GymPricingTier {
  id: string;
  name: string;
  monthlyPriceInr: number;
  annualMonthlyPriceInr: number;
  branchCap: string;
  memberCap: string;
  summary: string;
  features: string[];
  recommended?: boolean;
}

const PRICING_TIERS: GymPricingTier[] = [
  {
    id: 'plan_starter',
    name: 'Starter Studio',
    monthlyPriceInr: 1999,
    annualMonthlyPriceInr: 1599,
    branchCap: '1 Branch',
    memberCap: 'Up to 350 Members',
    summary: 'Built for independent fitness gyms and boutique coaching studios.',
    features: [
      'Member CRM & Membership Lifecycles',
      'GST Billing, Receipts & Due Reminders',
      'Lead Pipeline & Trial Tracking',
      'Staff Payroll & Expense Ledger',
    ],
  },
  {
    id: 'plan_growth',
    name: 'Growth Club',
    monthlyPriceInr: 3999,
    annualMonthlyPriceInr: 3199,
    branchCap: 'Up to 3 Branches',
    memberCap: 'Up to 1,500 Members',
    summary: 'Complete automation, biometric sync, and multi-trainer scheduling.',
    recommended: true,
    features: [
      'Biometric & QR Turnstile Bridge',
      'WhatsApp Automated Renewal Workflows',
      'Personal Training & Group Class Bookings',
      'Equipment Maintenance & P&L Reconciliation',
    ],
  },
  {
    id: 'plan_franchise',
    name: 'Franchise Chain',
    monthlyPriceInr: 7999,
    annualMonthlyPriceInr: 6399,
    branchCap: 'Unlimited Branches',
    memberCap: 'Unlimited Members',
    summary: 'Enterprise multi-city command portal with strict branch RBAC.',
    features: [
      'Branch-Scoped Manager Permissions',
      'Consolidated Multi-Branch P&L & Analytics',
      'Priority Onboarding & Data Migration',
      'Dedicated Akaal Innovations Support SLA',
    ],
  },
];

interface PricingModalProps {
  open: boolean;
  onClose: () => void;
  onSelectRegister: (planName: string, planId: string) => void;
  onExplorePreview?: () => void;
}

export function PricingModal({
  open,
  onClose,
  onSelectRegister,
  onExplorePreview,
}: PricingModalProps) {
  const [annual, setAnnual] = useState(true);
  const prefersReducedMotion = useReducedMotion();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gymos-pricing-title"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/logo_635a9338.png"
              alt="Akaal Innovations"
              className="h-8 w-auto object-contain"
            />
            <div>
              <h2 id="gymos-pricing-title" className="font-display text-lg font-bold text-slate-900">
                GymOS Subscription Plans
              </h2>
              <p className="text-xs text-slate-500">
                Choose your plan · Workspace is activated after owner verification
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setAnnual(false)}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  !annual ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnual(true)}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  annual ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Annual · Save 20%
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="Close pricing plans modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-5">
          {PRICING_TIERS.map((tier) => {
            const displayPrice = annual ? tier.annualMonthlyPriceInr : tier.monthlyPriceInr;
            return (
              <div
                key={tier.id}
                className={`rounded-xl p-5 border flex flex-col justify-between transition-colors ${
                  tier.recommended
                    ? 'border-blue-600 bg-blue-50/40'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {tier.name}
                    </h3>
                    {tier.recommended && (
                      <span className="text-xs font-semibold text-blue-700">Popular</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mb-4">
                    {tier.branchCap} · {tier.memberCap}
                  </div>

                  <div className="mb-3 flex items-baseline gap-1">
                    <span className="font-mono-tabular text-2xl font-bold text-slate-900">
                      ₹{displayPrice.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-slate-500">/ month</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed mb-4">{tier.summary}</p>

                  <ul className="space-y-2 text-xs text-slate-700 mb-6">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectRegister(tier.name, tier.id);
                    onClose();
                  }}
                  className={`w-full h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    tier.recommended
                      ? 'bg-blue-700 hover:bg-blue-800 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  <span>Select Plan & Request Access</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span>All prices exclude 18% GST. Cancel or upgrade plans anytime.</span>
          {onExplorePreview && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onExplorePreview();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-medium cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-blue-700" />
              <span>Try Interactive Demo Sandbox</span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
