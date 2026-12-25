import React, { useState } from 'react';
import { Cpu, Plus, RefreshCw, Search, X } from 'lucide-react';
import {
  filterByBranch,
  type DemoAttendanceRecord,
  type DemoBranchId,
} from '../../../data/previewDemoData.ts';
import { useDemoSandbox } from '../../../context/DemoSandboxContext.tsx';
import { SimpleBarChart } from '../../charts/SimpleCharts.tsx';

interface PreviewAttendanceProps {
  branchFilter: DemoBranchId;
}

export function PreviewAttendance({ branchFilter }: PreviewAttendanceProps) {
  const { state, recordAttendance, resolveAttendance, syncDeviceSimulator } = useDemoSandbox();

  const [methodTab, setMethodTab] = useState<'ALL' | DemoAttendanceRecord['method']>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | DemoAttendanceRecord['status']>('ALL');
  const [search, setSearch] = useState('');
  const [showCheckInModal, setShowCheckInModal] = useState(false);

  const [selectedMemberId, setSelectedMemberId] = useState(state.members[0]?.id || '');
  const [checkInMethod, setCheckInMethod] = useState<DemoAttendanceRecord['method']>('Manual');
  const [checkInBranchId, setCheckInBranchId] = useState(
    branchFilter !== 'ALL' ? branchFilter : state.branches[0]?.id || 'branch_indiranagar'
  );

  const allEvents = filterByBranch(state.attendance, branchFilter);
  const devices = filterByBranch(state.devices, branchFilter);

  const filtered = allEvents.filter((e) => {
    if (methodTab !== 'ALL' && e.method !== methodTab) return false;
    if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return e.memberName.toLowerCase().includes(q) || e.memberCode.toLowerCase().includes(q);
  });

  const allowedCount = allEvents.filter((e) => e.status === 'Allowed').length;
  const deniedCount = allEvents.filter((e) => e.status === 'Denied').length;
  const reviewCount = allEvents.filter((e) => e.status === 'Review Required').length;

  const countHourSlot = (hour24: number) =>
    allEvents.filter((a) => {
      const m = a.entryTime.match(/(\d{1,2}):\d{2}\s*(AM|PM)/i);
      if (!m) return false;
      let h = Number.parseInt(m[1], 10);
      const meridiem = m[2].toUpperCase();
      if (meridiem === 'PM' && h < 12) h += 12;
      if (meridiem === 'AM' && h === 12) h = 0;
      return h === hour24;
    }).length;

  const peakData = [
    { label: '06 AM', value: countHourSlot(6) },
    { label: '07 AM', value: countHourSlot(7) },
    { label: '08 AM', value: countHourSlot(8) },
    { label: '09 AM', value: countHourSlot(9) },
    { label: '05 PM', value: countHourSlot(17) },
    { label: '06 PM', value: countHourSlot(18) },
    { label: '07 PM', value: countHourSlot(19) },
  ];

  const handleCheckInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) return;
    recordAttendance({
      memberId: selectedMemberId,
      method: checkInMethod,
      branchId: checkInBranchId,
    });
    setShowCheckInModal(false);
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Total Events Today (TEST DATA)</div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900">{allEvents.length}</div>
          <div className="text-[11px] text-slate-500">Immutable raw log preserved</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Allowed Check-Ins</div>
          <div className="font-mono-tabular text-2xl font-semibold text-emerald-700">{allowedCount}</div>
          <div className="text-[11px] text-slate-500">Active memberships verified</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Denied Events Preserved</div>
          <div className="font-mono-tabular text-2xl font-semibold text-red-700">{deniedCount}</div>
          <div className="text-[11px] text-slate-500">Expired / Frozen blocks logged</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Review Required</div>
          <div className="font-mono-tabular text-2xl font-semibold text-amber-700">{reviewCount}</div>
          <div className="text-[11px] text-slate-500">Deduplication & manual queue</div>
        </div>
      </div>

      {/* Peak Hour Chart + Simulated Biometric Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
            Peak-Hour Check-In Trend
          </h2>
          <p className="text-xs text-slate-500 mb-4">Hourly distribution (TEST DATA)</p>
          <SimpleBarChart data={peakData} primaryLabel="Punches" primaryColor="#1D4ED8" />
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-700" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Biometric Device Bridge Status (Simulator Sandbox)
              </h2>
            </div>
            <span className="text-xs font-mono text-amber-700">SIMULATED · NO HARDWARE</span>
          </div>
          <div className="divide-y divide-slate-100">
            {devices.map((d) => (
              <div key={d.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">
                    {d.name} · <span className="font-mono text-slate-600">{d.vendor} {d.model}</span>
                  </div>
                  <div className="text-slate-500">
                    Firmware {d.firmware} · {d.protocol} · {d.branchName}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right font-mono">
                    <div className={d.status === 'Simulated Online' ? 'text-emerald-700' : 'text-amber-700'}>
                      {d.status}
                    </div>
                    <div className="text-slate-500">{d.lastSync}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => syncDeviceSimulator(d.id)}
                    className="h-8 px-2.5 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Simulate Sync</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Attendance Table + Method Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'Biometric', 'Face Recognition', 'RFID', 'QR', 'Manual'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethodTab(m)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  methodTab === m ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {m === 'ALL' ? 'All Methods' : m}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search member..."
                className="h-9 pl-8 pr-3 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <select
              aria-label="Filter by attendance outcome"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | DemoAttendanceRecord['status'])}
              className="h-9 px-2.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Outcomes</option>
              <option value="Allowed">Allowed</option>
              <option value="Denied">Denied</option>
              <option value="Review Required">Review Required</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setSelectedMemberId(state.members[0]?.id || '');
                setCheckInBranchId(branchFilter !== 'ALL' ? branchFilter : state.branches[0]?.id || '');
                setShowCheckInModal(true);
              }}
              className="h-9 px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Demo Check-In</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Method & Device</th>
                <th className="py-3 px-4">Entry / Exit</th>
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4">Outcome</th>
                <th className="py-3 px-4">Audit Note & Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{a.memberName}</div>
                    <div className="text-xs font-mono text-slate-500">{a.memberCode} · {a.dataLabel}</div>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <div className="font-medium text-slate-800">{a.method}</div>
                    <div className="text-slate-500">{a.deviceName}</div>
                  </td>
                  <td className="py-3 px-4 font-mono-tabular text-xs text-slate-700">
                    {a.entryTime} → {a.exitTime}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{a.branchName}</td>
                  <td className={`py-3 px-4 text-xs font-semibold ${
                    a.status === 'Allowed'
                      ? 'text-emerald-700'
                      : a.status === 'Denied'
                      ? 'text-red-700'
                      : 'text-amber-700'
                  }`}>
                    {a.status}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>{a.reason}</span>
                      {a.status === 'Review Required' && (
                        <button
                          type="button"
                          onClick={() => resolveAttendance(a.id, 'Allowed', 'Approved after duplicate review (Demo Sandbox)')}
                          className="px-2 py-1 rounded-md border border-emerald-300 bg-emerald-50 text-emerald-800 font-medium cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Demo Check-In Modal */}
      {showCheckInModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form
            onSubmit={handleCheckInSubmit}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Record Demo Attendance Event (TEST DATA)
              </h3>
              <button type="button" onClick={() => setShowCheckInModal(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Evaluates the member&apos;s Demo Sandbox membership status automatically (Active = Allowed, Expired/Frozen/Cancelled = Denied preserved). No real hardware commands are issued.
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Member</label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.memberCode} · {m.status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Check-In Method</label>
                <select
                  value={checkInMethod}
                  onChange={(e) => setCheckInMethod(e.target.value as DemoAttendanceRecord['method'])}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Manual">Manual Front-Desk</option>
                  <option value="QR">Member App QR</option>
                  <option value="Biometric">Biometric Fingerprint (Simulator)</option>
                  <option value="Face Recognition">Face Recognition (Simulator)</option>
                  <option value="RFID">RFID Card (Simulator)</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Branch Gate</label>
                <select
                  value={checkInBranchId}
                  onChange={(e) => setCheckInBranchId(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.shortName}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCheckInModal(false)} className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                Log Check-In (TEST DATA)
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
