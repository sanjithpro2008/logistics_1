import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, type LinkProps } from 'react-router-dom';
import { TruckShape } from '@/components/Scenery';

const COVER_MS = 700;
const REVEAL_MS = 600;

type Trip = { to: string; label: string; phase: 'cover' | 'reveal' };

const TransitionContext = createContext<(to: string, label: string) => void>(() => {});

/** A sunset curtain sweeps across with a truck while the next screen loads behind it. */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [trip, setTrip] = useState<Trip | null>(null);

  useEffect(() => {
    if (!trip) return;
    const id = window.setTimeout(
      () => {
        if (trip.phase === 'cover') {
          navigate(trip.to);
          window.scrollTo(0, 0);
          setTrip({ ...trip, phase: 'reveal' });
        } else {
          setTrip(null);
        }
      },
      trip.phase === 'cover' ? COVER_MS : REVEAL_MS,
    );
    return () => window.clearTimeout(id);
    // navigate changes identity after every route change; the timer must only follow the trip.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip]);

  const go = (to: string, label: string) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return navigate(to);
    setTrip((current) => current ?? { to, label, phase: 'cover' });
  };

  return (
    <TransitionContext.Provider value={go}>
      {children}
      {trip && (
        <div
          className={`fixed inset-0 z-[100] overflow-hidden bg-gradient-to-b from-[#14213d] via-[#7c3a5c] to-[#e08a52] ${
            trip.phase === 'cover' ? 'll-wipe-in' : 'll-wipe-out'
          }`}
          role="status"
        >
          <p className="absolute inset-x-0 top-1/3 text-center text-3xl font-extrabold tracking-tight text-white drop-shadow sm:text-5xl">
            {trip.label}
          </p>
          <div className="absolute inset-x-0 bottom-0 h-1/4 bg-[#10182f]">
            <div className="mt-8 border-t-4 border-dashed border-amber-400/70" />
          </div>
          <svg viewBox="0 0 175 80" className="ll-cross absolute bottom-[calc(25%-3.5rem)] w-48 sm:w-64" aria-hidden="true">
            <TruckShape />
          </svg>
        </div>
      )}
    </TransitionContext.Provider>
  );
}

/** A link that plays the transition. Ctrl/Cmd-click and middle-click still open a new tab. */
export function TransitionLink({ to, label, onClick, ...rest }: Omit<LinkProps, 'to'> & { to: string; label: string }) {
  const go = useContext(TransitionContext);
  return (
    <Link
      {...rest}
      to={to}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        go(to, label);
      }}
    />
  );
}
