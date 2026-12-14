'use client';

import React, { Suspense, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

import { I18nextProvider } from 'react-i18next';
import i18n, { setLanguageMessages } from '../../i18n';
import { LangContext } from '../context/LangContext';
import { GlobalStateProvider } from './GlobalStateContext';
import Navbar from './Navbar/Navbar';
import Footer from './Footer/Footer';
import ScrollToTop from './ScrollToTop';
import NavProgress from './NavProgress/NavProgress';
import { startEnquiryTracking } from '../util/analytics';
import { startWhatsAppMessages } from '../util/whatsapp';
import { startPhotoFade } from '../util/photo-fade';
import { captureSource } from '../util/visit-source';
import { SHOW_TOASTS_EVENT } from '../util/toast';

const ToastHost = dynamic(() => import('./ToastHost'), { ssr: false });
const CookieBanner = dynamic(() => import('./CookieBanner/CookieBanner'), { ssr: false });
// the chat assistant's button (its window is downloaded on the first tap)
const ChatLauncher = dynamic(() => import('./Chat/ChatLauncher'), { ssr: false });

export default function AppShell({ children, lang, messages }) {
  // Initialize i18n language from URL param
  useEffect(() => {
    setLanguageMessages(lang, messages);
    // Persist to localStorage for non-SSG pages
    if (typeof window !== 'undefined') {
      localStorage.setItem('language', lang);
    }
  }, [lang, messages]);

  // Pop-up messages: the toast code is only loaded the first time a message is sent
  const [showToasts, setShowToasts] = useState(false);
  useEffect(() => {
    const show = () => setShowToasts(true);
    window.addEventListener(SHOW_TOASTS_EVENT, show);
    return () => window.removeEventListener(SHOW_TOASTS_EVENT, show);
  }, []);

  // The cookie bar and the chat button are added once the page has loaded and the browser is
  // idle (2026-11-29: they used to start during the page's start-up work, which made phones
  // busy longer; competitor benchmark). Neither is in the built HTML anyway.
  const [extras, setExtras] = useState(false);
  useEffect(() => {
    let idle;
    const show = () => {
      idle = window.requestIdleCallback
        ? window.requestIdleCallback(() => setExtras(true), { timeout: 2000 })
        : window.setTimeout(() => setExtras(true), 300);
    };
    if (document.readyState === 'complete') show();
    else window.addEventListener('load', show, { once: true });
    return () => {
      window.removeEventListener('load', show);
      if (idle && window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  // Count WhatsApp / call / email / directions taps in Google Analytics
  useEffect(() => startEnquiryTracking(), []);

  // WhatsApp buttons open a chat with a ready message (the stone, or the page, + its address)
  useEffect(() => startWhatsAppMessages((key, vars) => i18n.t(key, vars)), []);

  // Stone and Gallery photos fade in over their own colour while they load
  useEffect(() => startPhotoFade(), []);

  // Where this visitor came from (Google, LinkedIn, a campaign link...), sent with enquiries
  useEffect(() => captureSource(), []);

  // Set html lang + dir
  useEffect(() => {
    document.documentElement.lang = lang;
    document.body.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Initialise i18n synchronously for the current page
  // (messages = this language's texts, passed from the [lang] root layout)
  setLanguageMessages(lang, messages);

  return (
    <LangContext.Provider value={lang}>
      <I18nextProvider i18n={i18n}>
        <GlobalStateProvider>
          <ScrollToTop />
          <NavProgress />
          <div className="main">
            <Navbar />
            {showToasts && <ToastHost />}
            <div id="main-content" className="main-content">
              <div className="route-wrapper">{children}</div>
            </div>
            {/* own Suspense boundary: hydrated as a separate, smaller step (speed, 2026-12-09) */}
            <Suspense fallback={null}>
              <Footer />
            </Suspense>
            {extras && <CookieBanner />}
            {extras && <ChatLauncher />}
          </div>
        </GlobalStateProvider>
      </I18nextProvider>
    </LangContext.Provider>
  );
}
