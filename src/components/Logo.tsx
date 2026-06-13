import React from "react";

/** GNRG sunrise-over-panels mark. */
export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <defs>
        <linearGradient id="gnrg-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2ea85d" />
          <stop offset="100%" stopColor="#0e3a22" />
        </linearGradient>
        <linearGradient id="gnrg-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd96a" />
          <stop offset="100%" stopColor="#f5a81e" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="46" height="46" rx="13" fill="url(#gnrg-bg)" />
      <rect x="1" y="1" width="46" height="46" rx="13" fill="none" stroke="rgba(255,255,255,0.14)" />
      {/* sun */}
      <circle cx="24" cy="22" r="7.2" fill="url(#gnrg-sun)" />
      <g stroke="#ffd96a" strokeWidth="2.2" strokeLinecap="round">
        <path d="M24 9.5v3" />
        <path d="M33.3 13.2l-2.1 2.1" />
        <path d="M14.7 13.2l2.1 2.1" />
        <path d="M36.5 22h-3" />
        <path d="M11.5 22h3" />
      </g>
      {/* panel slats */}
      <g stroke="#eafff2" strokeWidth="2.6" strokeLinecap="round">
        <path d="M12 32.5h24" opacity="0.95" />
        <path d="M14.5 37.5h19" opacity="0.6" />
      </g>
    </svg>
  );
}

export function Logo({ light = true }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <LogoMark />
      <div className="leading-none">
        <div className={`font-display text-[19px] font-bold tracking-tight ${light ? "text-white" : "text-pine"}`}>
          GNRG<span className="text-leaf-400"> Dialer</span>
        </div>
        <div className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${light ? "text-leaf-300/80" : "text-moss"}`}>
          AI Qualification Desk
        </div>
      </div>
    </div>
  );
}
