import { ArrowRight, Package, Truck, UserCog } from 'lucide-react';
import { TruckShape } from '@/components/Scenery';
import { TransitionLink } from '@/components/PageTransition';

const roles = [
  {
    to: '/merchant',
    icon: Package,
    title: 'Merchant',
    text: 'Add cargo, review offers and track your deliveries.',
    top: 'border-t-orange-400',
    hover: 'hover:bg-orange-700/60',
  },
  {
    to: '/transporter',
    icon: Truck,
    title: 'Transporter',
    text: 'Set up your profile, receive merchant requests, send offers and deliver cargo.',
    top: 'border-t-emerald-400',
    hover: 'hover:bg-emerald-700/60',
  },
  {
    to: '/admin',
    icon: UserCog,
    title: 'Admin',
    text: 'Watch the live fleet, cargo, warnings and problems.',
    top: 'border-t-[#c084fc]',
    hover: 'hover:bg-[#7e22ce]/60',
  },
];

function Backdrop() {
  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ll-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14213d" />
          <stop offset=".55" stopColor="#7c3a5c" />
          <stop offset=".85" stopColor="#f97316" />
          <stop offset="1" stopColor="#fcd34d" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#ll-sky)" />
      <g className="ll-sunrise">
        <circle cx="1180" cy="560" r="120" fill="#fde68a" opacity=".9" />
      </g>
      <g fill="#fde8d7" opacity=".14">
        <g className="ll-cloud">
          <ellipse cx="300" cy="170" rx="170" ry="26" />
          <ellipse cx="390" cy="150" rx="90" ry="26" />
        </g>
        <g className="ll-cloud" style={{ animationDuration: '44s', animationDelay: '-20s' }}>
          <ellipse cx="1180" cy="260" rx="200" ry="22" />
          <ellipse cx="1100" cy="244" rx="90" ry="22" />
        </g>
      </g>
      <path d="M0 640L220 470 420 620 650 430 900 640 1150 500 1380 640 1600 520V900H0Z" fill="#3b2a5a" opacity=".8" />
      <path d="M0 720L300 590 560 700 860 580 1160 710 1420 610 1600 700V900H0Z" fill="#1f1a3d" />
      <rect y="760" width="1600" height="140" fill="#10182f" />
      <path d="M0 840H1600" stroke="#fbbf24" strokeWidth="6" strokeDasharray="50 40" />
      <g className="ll-drive" style={{ animationDuration: '16s' }}>
        <g transform="translate(0 735)"><TruckShape /></g>
      </g>
      <g className="ll-drive" style={{ animationDuration: '11s', animationDelay: '-5s' }}>
        <g transform="translate(0 800) scale(.9)"><TruckShape /></g>
      </g>
    </svg>
  );
}

export function Launch() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden text-white">
      <Backdrop />
      <div className="relative mx-auto w-full max-w-4xl px-5 py-14 text-center">
        <h1 className="ll-rise text-5xl font-extrabold tracking-tight drop-shadow-lg sm:text-7xl">
          Load<span className="text-orange-400">Loop</span>
        </h1>
        <p className="ll-rise mx-auto mt-3 max-w-xl text-base text-orange-50" style={{ animationDelay: '0.15s' }}>
          Smart truck matching that helps small businesses ship for less. Choose how you want to continue.
        </p>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {roles.map(({ to, icon: Icon, title, text, top, hover }, i) => (
            <div key={to} className="ll-rise flex" style={{ animationDelay: `${0.3 + i * 0.15}s` }}>
              <TransitionLink
                to={to}
                label={title}
                className={`group w-full rounded-3xl border-2 border-t-[5px] border-white/35 bg-[#0f172a]/45 p-7 backdrop-blur-md transition duration-200 hover:-translate-y-2 hover:scale-[1.03] ${top} ${hover}`}
              >
                <Icon className="mx-auto h-9 w-9 transition-transform duration-300 group-hover:scale-125" />
                <h2 className="mt-3 text-xl font-bold">{title}</h2>
                <p className="mt-1 text-sm text-orange-50">{text}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-amber-200">
                  Continue
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                </span>
              </TransitionLink>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
