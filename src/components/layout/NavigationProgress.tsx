'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

function isModifiedEvent(event: MouseEvent) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
}

function shouldHandleLink(anchor: HTMLAnchorElement) {
  if (anchor.target && anchor.target !== '_self') return false;
  if (anchor.hasAttribute('download')) return false;
  const href = anchor.getAttribute('href');
  if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return false;
  const url = new URL(href, window.location.href);
  if (url.origin !== window.location.origin) return false;
  const current = new URL(window.location.href);
  if (url.pathname === current.pathname && url.search === current.search && url.hash) return false;
  if (url.pathname === current.pathname && url.search === current.search) return false;
  return true;
}

export default function NavigationProgress() {
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const doneRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (doneRef.current) window.clearTimeout(doneRef.current);
    timerRef.current = null;
    doneRef.current = null;
  };

  const start = () => {
    clearTimers();
    setActive(true);
    setProgress(18);
    timerRef.current = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 92) return p;
        const bump = p < 50 ? 18 : p < 75 ? 10 : 4;
        return Math.min(92, p + bump);
      });
    }, 100);
    // Safety: if navigation was prevented or took too long, clear the indicator.
    doneRef.current = window.setTimeout(() => {
      setActive(false);
      setProgress(0);
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
    }, 8000);
  };

  const finish = () => {
    clearTimers();
    setProgress(100);
    doneRef.current = window.setTimeout(() => {
      setActive(false);
      setProgress(0);
    }, 120);
  };

  useEffect(() => {
    // When route changes, finish any in-flight progress.
    finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (isModifiedEvent(event)) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (!shouldHandleLink(anchor)) return;
      start();
    };

    const onSubmit = (event: Event) => {
      const form = event.target as HTMLFormElement | null;
      if (!form) return;
      if (form.dataset.noProgress === 'true') return;
      // Show a small signal for full navigation form submits.
      if (form.method?.toLowerCase() === 'get') start();
    };

    const onBeforeUnload = () => start();

    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit, true);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('submit', onSubmit, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!active) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-[200] h-1 bg-transparent pointer-events-none" aria-hidden="true">
      <div
        className="h-full bg-[#16a34a] shadow-[0_0_10px_rgba(22,163,74,0.7)] transition-[width] duration-100 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
