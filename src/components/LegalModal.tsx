import React, { useState } from 'react';
import { X } from 'lucide-react';

export type LegalTab = 'about' | 'support' | 'terms' | 'privacy';

interface LegalModalProps {
  activeTab: LegalTab | null;
  onClose: () => void;
  onSelectTab: (tab: LegalTab) => void;
}

export function LegalModal({ activeTab, onClose, onSelectTab }: LegalModalProps) {
  if (!activeTab) return null;

  const tabs: Array<{ id: LegalTab; label: string }> = [
    { id: 'about', label: 'About GymOS' },
    { id: 'support', label: 'Contact Support' },
    { id: 'terms', label: 'Terms of Service' },
    { id: 'privacy', label: 'Privacy Policy' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/logo_635a9338.png"
              alt="Akaal Innovations"
              className="h-8 w-auto object-contain"
            />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                GymOS by Akaal Innovations
              </h2>
              <p className="text-xs text-slate-500">One Platform. Every Gym Operation.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close legal dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-3 border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'border-blue-700 text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6 overflow-y-auto text-sm text-slate-700 space-y-4 leading-relaxed">
          {activeTab === 'about' && (
            <>
              <p>
                <strong>GymOS</strong> is a proprietary multi-tenant Gym Management CRM SaaS platform owned, developed, and commercially operated by <strong>Akaal Innovations India Pvt. Ltd.</strong>
              </p>
              <p>
                Designed specifically for Indian fitness clubs, boutique studios, personal training centres, and multi-branch gym chains, GymOS unifies Member CRM, Membership Lifecycles, Leads, Biometric Attendance, GST Billing, Expenses, Staff, Classes, Equipment Maintenance, and practical AI intelligence under strict tenant isolation.
              </p>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="font-semibold text-slate-900">Configurable Corporate Profile</div>
                <div>Legal Entity: Akaal Innovations India Pvt. Ltd.</div>
                <div>Registered Address: [Configurable in Platform Settings]</div>
                <div>Corporate Identity Number (CIN): [Configurable in Platform Settings]</div>
                <div>GSTIN: [Configurable in Platform Settings]</div>
              </div>
            </>
          )}

          {activeTab === 'support' && (
            <>
              <p>
                Authorized gym administrators and platform trial customers can reach Akaal Innovations Support through the Platform Support Centre or your configured commercial support channel.
              </p>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="font-semibold text-slate-900">Support Channels (Configurable)</div>
                <div>Support Email: [Configured in Platform Settings]</div>
                <div>Support Hours: Monday – Saturday, 09:30 AM – 06:30 PM IST</div>
                <div>Emergency Biometric / Billing Escalations: Audited Support Ticket Workflow</div>
              </div>
            </>
          )}

          {activeTab === 'terms' && (
            <>
              <p>
                Access to GymOS by Akaal Innovations is governed by an active commercial subscription or authorized trial agreement between Akaal Innovations India Pvt. Ltd. and the subscribing gym organization.
              </p>
              <p>
                Customer organizations retain ownership of their member, payment, and operational records. Akaal Innovations enforces organization and branch isolation and never grants unrestricted silent access to private tenant records; support access requires explicit authorization and audit logging.
              </p>
            </>
          )}

          {activeTab === 'privacy' && (
            <>
              <p>
                GymOS isolates each subscribing gym&apos;s personal identifiable information (member contact details, attendance events, and billing records) within organization-scoped data boundaries.
              </p>
              <p>
                Biometric integrations prefer on-device template matching and avoid storing raw fingerprint templates or face images in cloud databases. WhatsApp communications follow explicit member consent and opt-out rules.
              </p>
            </>
          )}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>© 2026 Akaal Innovations India Pvt. Ltd. All rights reserved.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function BrandFooter() {
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  return (
    <>
      <footer className="bg-white border-t border-slate-200 px-4 sm:px-6 py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/logo_635a9338.png"
              alt="Akaal Innovations"
              className="h-5 w-auto object-contain"
            />
            <span>
              <strong className="text-slate-700 font-medium">GymOS by Akaal Innovations</strong>
              {' · '}© 2026 Akaal Innovations India Pvt. Ltd.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => setLegalTab('about')} className="hover:text-slate-900 cursor-pointer">
              About GymOS
            </button>
            <button type="button" onClick={() => setLegalTab('support')} className="hover:text-slate-900 cursor-pointer">
              Contact Support
            </button>
            <button type="button" onClick={() => setLegalTab('terms')} className="hover:text-slate-900 cursor-pointer">
              Terms of Service
            </button>
            <button type="button" onClick={() => setLegalTab('privacy')} className="hover:text-slate-900 cursor-pointer">
              Privacy Policy
            </button>
          </div>
        </div>
      </footer>
      <LegalModal
        activeTab={legalTab}
        onClose={() => setLegalTab(null)}
        onSelectTab={setLegalTab}
      />
    </>
  );
}
