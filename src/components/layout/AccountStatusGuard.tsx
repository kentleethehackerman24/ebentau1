'use client';

import { useEffect, useRef } from 'react';
import { useSession, signOut } from 'next-auth/react';

/**
 * The JWT still says VERIFIED after an admin suspends an account, so middleware
 * alone cannot react on the next refresh. This guard checks the live database
 * status on mount, when the tab becomes visible again, and every 30 seconds,
 * then routes the user to the suspension explanation while ending the stale
 * session. Checking on every client navigation was an avoidable API round-trip.
 */
export default function AccountStatusGuard() {
  const { status } = useSession();
  const leavingRef = useRef(false);

  useEffect(() => {
    if (status !== 'authenticated' || leavingRef.current) return;
    if (window.location.pathname === '/suspended') return;

    let cancelled = false;
    let lastCheck = 0;

    const check = async () => {
      if (cancelled || leavingRef.current) return;
      if (window.location.pathname === '/suspended') return;
      lastCheck = Date.now();
      try {
        const res = await fetch('/api/account-status', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || leavingRef.current) return;
        if (data.status === 'SUSPENDED' || data.status === 'BANNED') {
          leavingRef.current = true;
          await signOut({ callbackUrl: '/suspended' });
        }
      } catch {
        // Offline/failed check — try again on the next focus or interval.
      }
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheck > 15_000) {
        void check();
      }
    };

    void check();
    const interval = setInterval(() => void check(), 30_000);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [status]);

  return null;
}
