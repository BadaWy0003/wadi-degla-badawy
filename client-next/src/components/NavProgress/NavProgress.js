'use client';

// Gold loading bar + slow connection note (owner, 2026-12-14).
// A thin gold line runs across the top when a link to another page is tapped and the next
// page takes longer than a moment; after 6 seconds a note says the page is still loading.
// A separate note shows while the phone or computer is offline. Texts: loading.* (editable
// in the admin panel, Website → Whole website → Slow connection notes).

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import './NavProgress.css';

const SHOW_AFTER = 150; // fast page changes show nothing
const SLOW_AFTER = 6000;
const GIVE_UP_AFTER = 30000; // never leave the bar on screen for ever

const trim = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

export default function NavProgress() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const [phase, setPhase] = useState('idle'); // idle | loading | done
  const [slow, setSlow] = useState(false);
  const [offline, setOffline] = useState(false);
  const timers = useRef([]);
  const active = useRef(false);
  const pathRef = useRef(pathname);

  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const stop = useCallback((finished) => {
    if (!active.current) return;
    active.current = false;
    clear();
    setSlow(false);
    setPhase((p) => (p === 'loading' && finished ? 'done' : 'idle'));
    if (finished) timers.current.push(window.setTimeout(() => setPhase('idle'), 450));
  }, []);

  const start = useCallback(() => {
    if (active.current) return;
    active.current = true;
    clear();
    timers.current.push(
      window.setTimeout(() => setPhase('loading'), SHOW_AFTER),
      window.setTimeout(() => setSlow(true), SLOW_AFTER),
      window.setTimeout(() => stop(false), GIVE_UP_AFTER),
    );
  }, [stop]);

  // the new page has arrived
  useEffect(() => {
    pathRef.current = pathname;
    stop(true);
  }, [pathname, stop]);

  useEffect(() => {
    const onClick = (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.hasAttribute('download')) return;
      if (a.target && a.target !== '_self') return;
      let url;
      try {
        url = new URL(a.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      // files (spec sheets, PDFs, photos) are downloads, not pages
      if (
        /^\/(files|uploads|Assets)\//.test(url.pathname) ||
        /\.[a-z0-9]{2,5}$/i.test(url.pathname)
      )
        return;
      // same page (a filter in the address, or a #section): no page change
      if (trim(url.pathname) === trim(pathRef.current || '')) return;
      start();
    };
    // Back / Forward buttons
    const onPop = () => {
      if (trim(window.location.pathname) !== trim(pathRef.current || '')) start();
    };
    const onOnline = () => setOffline(!navigator.onLine);
    document.addEventListener('click', onClick);
    window.addEventListener('popstate', onPop);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOnline);
    onOnline();
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOnline);
      clear();
    };
  }, [start]);

  const note = offline ? t('loading.offline') : slow ? t('loading.slow') : '';

  return (
    <>
      <div className={`wd-progress is-${phase}`} aria-hidden="true">
        <span />
      </div>
      <div className={`wd-netnote${note ? ' is-on' : ''}`} role="status" aria-live="polite">
        {note && (
          <>
            <span className="wd-netnote-dot" aria-hidden="true" />
            {note}
          </>
        )}
      </div>
    </>
  );
}
