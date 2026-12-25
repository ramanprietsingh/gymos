import React, { useState } from 'react';

interface BarDatum {
  label: string;
  value: number;
  secondaryValue?: number;
}

export function SimpleBarChart({
  data,
  primaryLabel,
  secondaryLabel,
  formatValue = (v) => String(v),
  primaryColor = '#1D4ED8',
  secondaryColor = '#94A3B8',
}: {
  data: BarDatum[];
  primaryLabel: string;
  secondaryLabel?: string;
  formatValue?: (v: number) => string;
  primaryColor?: string;
  secondaryColor?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.value, d.secondaryValue ?? 0])
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ backgroundColor: primaryColor }} />
            {primaryLabel}
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ backgroundColor: secondaryColor }} />
              {secondaryLabel}
            </span>
          )}
        </div>
        <div className="font-mono-tabular text-slate-700 min-h-[16px]">
          {hoveredIdx !== null && data[hoveredIdx]
            ? `${data[hoveredIdx].label}: ${formatValue(data[hoveredIdx].value)}${
                secondaryLabel && data[hoveredIdx].secondaryValue !== undefined
                  ? ` · ${secondaryLabel}: ${formatValue(data[hoveredIdx].secondaryValue!)}`
                  : ''
              }`
            : 'Hover a bar to inspect values'}
        </div>
      </div>

      <div className="w-full h-44 flex items-end gap-2 pt-4 pb-1 border-b border-slate-200">
        {data.map((d, idx) => {
          const primaryH = Math.max(4, Math.round((d.value / maxVal) * 140));
          const secondaryH =
            d.secondaryValue !== undefined
              ? Math.max(4, Math.round((d.secondaryValue / maxVal) * 140))
              : 0;
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={d.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex-1 flex flex-col items-center justify-end gap-1 h-full rounded-t-md px-0.5 transition-colors ${
                isHovered ? 'bg-slate-50' : ''
              }`}
            >
              <div className="w-full flex items-end justify-center gap-1 flex-1">
                <div
                  className="w-full max-w-[20px] rounded-t-xs transition-opacity"
                  style={{
                    height: `${primaryH}px`,
                    backgroundColor: primaryColor,
                    opacity: hoveredIdx === null || isHovered ? 1 : 0.6,
                  }}
                />
                {d.secondaryValue !== undefined && (
                  <div
                    className="w-full max-w-[20px] rounded-t-xs transition-opacity"
                    style={{
                      height: `${secondaryH}px`,
                      backgroundColor: secondaryColor,
                      opacity: hoveredIdx === null || isHovered ? 1 : 0.6,
                    }}
                  />
                )}
              </div>
              <span className="text-[11px] font-mono-tabular text-slate-500 truncate max-w-full">
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
