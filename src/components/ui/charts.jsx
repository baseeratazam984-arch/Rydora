"use client";

import { formatCurrency } from "@/lib/format";

export function BarChart({
  data = [],
  height = 190,
  valueKey = "value",
  labelKey = "label",
  currency = "Rs",
  color = "#00BFA6",
  formatValue,
  className = "",
}) {
  const values = data.map((item) => Number(item[valueKey]) || 0);
  const max = Math.max(1, ...values);
  const ticks = 4;

  return (
    <div className={className}>
      <div className="relative" style={{ height }}>
        <div className="absolute inset-0 flex flex-col justify-between">
          {Array.from({ length: ticks + 1 }).map((_, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="w-10 shrink-0 text-right text-[10px] text-muted/70">
                {formatValue ? formatValue((max / ticks) * (ticks - index)) : Math.round((max / ticks) * (ticks - index))}
              </span>
              <span className="h-px flex-1 bg-line-soft" />
            </div>
          ))}
        </div>
        <div className="absolute inset-y-0 left-12 right-0 flex items-end gap-1.5 pb-px">
          {data.map((item, index) => {
            const value = Number(item[valueKey]) || 0;
            const percent = Math.max(value > 0 ? 4 : 0, (value / max) * 100);
            return (
              <div key={item.date || item.key || index} className="group relative flex h-full flex-1 flex-col justify-end">
                <div
                  className="w-full rounded-t-md transition-all duration-500 group-hover:opacity-90"
                  style={{
                    height: `${percent}%`,
                    background: `linear-gradient(180deg, ${color} 0%, ${color}55 100%)`,
                    minWidth: 3,
                  }}
                />
                <div className="pointer-events-none absolute -top-1 left-1/2 z-10 hidden -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-line bg-card px-2.5 py-1.5 text-[11px] shadow-xl group-hover:block">
                  <p className="font-semibold text-strong">
                    {formatValue ? formatValue(value) : `${currency} ${value.toLocaleString()}`}
                  </p>
                  <p className="text-muted">{item[labelKey] || item.label || item.date}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="ml-12 mt-2 flex items-center gap-1.5">
        {data.map((item, index) => (
          <span key={item.date || item.key || index} className="flex-1 truncate text-center text-[10px] text-muted">
            {item[labelKey] || item.label || item.date}
          </span>
        ))}
      </div>
    </div>
  );
}

export function LineChart({ data = [], height = 170, valueKey = "value", color = "#00BFA6", className = "" }) {
  const values = data.map((item) => Number(item[valueKey]) || 0);
  const max = Math.max(1, ...values);
  const width = 600;
  const step = data.length > 1 ? width / (data.length - 1) : width;
  const points = values.map((value, index) => `${index * step},${height - (value / max) * (height - 18) - 6}`);
  const area = `0,${height} ${points.join(" ")} ${width},${height}`;

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none" role="img" aria-label="Trend chart">
        <defs>
          <linearGradient id="line-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line key={ratio} x1="0" x2={width} y1={height * ratio} y2={height * ratio} stroke="#d9ebe7" strokeWidth="1" />
        ))}
        <polygon points={area} fill="url(#line-fill)" />
        <polyline points={points.join(" ")} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {values.map((value, index) => (
          <circle key={index} cx={index * step} cy={height - (value / max) * (height - 18) - 6} r="3" fill="#ffffff" stroke={color} strokeWidth="2" />
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-muted">
        {data.map((item, index) => (
          <span key={item.date || item.key || index}>{item.label || item.date}</span>
        ))}
      </div>
    </div>
  );
}

export function MiniBars({ data = [], valueKey = "value", height = 34, color = "#00BFA6" }) {
  const max = Math.max(1, ...data.map((item) => Number(item[valueKey]) || 0));
  return (
    <span className="inline-flex items-end gap-0.5" style={{ height }}>
      {data.map((item, index) => (
        <span
          key={index}
          className="w-1 rounded-sm"
          style={{
            height: `${Math.max(8, ((Number(item[valueKey]) || 0) / max) * 100)}%`,
            background: color,
            opacity: 0.4 + (index / Math.max(1, data.length - 1)) * 0.6,
          }}
        />
      ))}
    </span>
  );
}

export { formatCurrency };
