/** Shapes from the launch screen, reused across the consoles. */
export function TruckShape() {
  return (
    <g>
      <rect width="120" height="60" rx="6" fill="#c8643a" />
      <rect x="120" y="15" width="50" height="45" rx="6" fill="#e8955f" />
      <rect x="140" y="22" width="22" height="16" fill="#dbe4f5" />
      <circle cx="25" cy="66" r="12" fill="#0b1020" stroke="#6b7280" strokeWidth="3" />
      <circle cx="85" cy="66" r="12" fill="#0b1020" stroke="#6b7280" strokeWidth="3" />
      <circle cx="145" cy="66" r="12" fill="#0b1020" stroke="#6b7280" strokeWidth="3" />
    </g>
  );
}

/** Sunset sky, hills, road and a passing truck. Fills its (relative) parent. */
export function BannerScene() {
  return (
    <div className="absolute inset-0 bg-gradient-to-br from-[#14213d] via-[#5a3257] to-[#c9774f]" aria-hidden="true">
      <svg viewBox="0 0 1200 200" preserveAspectRatio="xMaxYMax slice" className="h-full w-full">
        <circle cx="960" cy="128" r="52" fill="#f6d58e" opacity="0.75" />
        <path d="M0 150L160 96 320 142 520 78 700 146 880 100 1060 148 1200 104V200H0Z" fill="#3b2a5a" opacity="0.65" />
        <path d="M0 172L220 128 430 166 660 134 900 172 1080 142 1200 168V200H0Z" fill="#1f1a3d" opacity="0.9" />
        <rect y="178" width="1200" height="22" fill="#10182f" />
        <path d="M0 192H1200" stroke="#e6b95a" strokeWidth="2" strokeDasharray="18 14" />
        <g className="ll-drive" style={{ animationDuration: '18s', animationDelay: '-4s' }}>
          <g transform="translate(0 161) scale(.36)"><TruckShape /></g>
        </g>
      </svg>
    </div>
  );
}

/** Faint hills along the bottom of every console page. */
export function Hills() {
  return (
    <svg viewBox="0 0 1600 220" preserveAspectRatio="none" className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-40 w-full" aria-hidden="true">
      <path d="M0 130L220 50 420 125 650 40 900 135 1150 55 1380 130 1600 60V220H0Z" fill="#7c3a5c" opacity="0.08" />
      <path d="M0 175L300 100 560 165 860 105 1160 175 1420 115 1600 165V220H0Z" fill="#3b2a5a" opacity="0.11" />
    </svg>
  );
}
