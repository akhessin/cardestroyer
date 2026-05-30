import React, { useState, useEffect } from 'react';
import { useTranslation } from '../i18n/TranslationContext';
import { InstallSheet } from './PremiumUI';

/**
 * iOS Add-to-Home-Screen hint.
 *
 * iOS Safari does NOT fire `beforeinstallprompt`, so we show a manual prompt
 * the first time the user completes a level on an iOS-Safari device. Dismissal
 * is sticky (localStorage 'cd_ios_a2hs_dismissed_v1').
 *
 * Render this near the top of <App>; pass `show={true}` once a trigger
 * (e.g. first level complete) fires.
 */
const STORAGE_KEY = 'cd_ios_a2hs_dismissed_v1';

const isIOSSafari = () => {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  if (!isIOS) return false;
  // Safari on iOS: WebKit but NOT Chrome/Firefox/Edge in-app browsers
  const isInApp = /CriOS|FxiOS|EdgiOS|GSA|FBAN|FBAV|Instagram|Line/.test(ua);
  if (isInApp) return false;
  // Already running in standalone PWA mode? hide.
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore - non-standard prop
  if (window.navigator.standalone === true) return false;
  return true;
};

export default function InstallPromptIOS({ show }) {
  // v2.2.21 — was hardcoded English; now localized via useTranslation so the
  // banner follows the player's selected language (reported: banner stayed
  // English while the rest of the UI was German). Subscribing to the context
  // also re-renders it live when the language is switched.
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!show) return;
    if (typeof localStorage === 'undefined') return;
    try {
      if (localStorage.getItem(STORAGE_KEY) === '1') return;
    } catch { /* private mode */ }
    if (!isIOSSafari()) return;
    // Delay so it doesn't fight celebration animations
    const t = setTimeout(() => setVisible(true), 1200);
    return () => clearTimeout(t);
  }, [show]);

  const dismiss = () => {
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch { /* ignore */ }
    setVisible(false);
  };

  if (!visible) return null;

  // Batch 2 (UI redesign): render the premium InstallSheet bottom-sheet instead of
  // the legacy grey banner. All the gating logic above (iOS-Safari detection,
  // 1.2s delay, sticky localStorage dismissal, live i18n) is preserved; only the
  // visual is swapped. `dismiss` persists the sticky flag, so closing the sheet
  // (button or backdrop tap) won't show it again.
  return <InstallSheet open={visible} onClose={dismiss} t={t} />;
}
