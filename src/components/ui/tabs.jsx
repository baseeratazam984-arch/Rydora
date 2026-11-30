"use client";

export function Tabs({ tabs = [], value, onChange, className = "", size = "md" }) {
  const pad = size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm";
  return (
    <div className={`no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border border-line bg-ink-2 p-1 ${className}`}>
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange?.(tab.value)}
            className={`${pad} shrink-0 rounded-lg font-semibold transition ${
              active ? "bg-gold text-[#141008] shadow-[0_4px_16px_-6px_rgba(214,168,79,0.8)]" : "text-muted hover:bg-white/5 hover:text-white"
            }`}
          >
            {tab.label}
            {tab.count !== undefined ? (
              <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${active ? "bg-black/15" : "bg-white/10"}`}>
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented({ options = [], value, onChange, className = "" }) {
  return (
    <div className={`inline-flex rounded-xl border border-line bg-ink-2 p-1 ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange?.(option.value)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            value === option.value ? "bg-gold text-[#141008]" : "text-muted hover:text-white"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
