import React, { useState, useEffect } from 'react';
import { useTranslation } from '../i18n/TranslationContext';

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cd-a2hs-title"
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 'env(safe-area-inset-bottom, 12px)',
        zIndex: 9999,
        display: 'flex',
        justifyContent: 'center',
        padding: '0 12px',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          pointerEvents: 'auto',
          maxWidth: 420,
          width: '100%',
          background: 'linear-gradient(135deg, rgba(20,20,28,0.92) 0%, rgba(35,15,15,0.92) 100%)',
          border: '1px solid rgba(255,200,80,0.35)',
          borderRadius: 18,
          padding: '16px 16px 14px',
          backdropFilter: 'blur(14px) saturate(160%)',
          WebkitBackdropFilter: 'blur(14px) saturate(160%)',
          color: '#fff',
          fontFamily: 'Fredoka, system-ui, sans-serif',
          boxShadow: '0 12px 40px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)',
          animation: 'cdA2hsIn 360ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <style>{`
          @keyframes cdA2hsIn {
            from { transform: translateY(40px); opacity: 0; }
            to   { transform: translateY(0); opacity: 1; }
          }
        `}</style>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div
            aria-hidden="true"
            style={{
              flex: '0 0 48px',
              width: 48,
              height: 48,
              borderRadius: 12,
              background: 'linear-gradient(135deg,#FF7A39 0%,#FFC857 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 28,
              boxShadow: '0 4px 14px rgba(255,140,60,0.4)',
            }}
          >
            🚗
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              id="cd-a2hs-title"
              style={{
                fontFamily: 'Bungee, system-ui',
                fontSize: 16,
                letterSpacing: 0.5,
                marginBottom: 4,
                color: '#FFC857',
              }}
            >
              {t('installPrompt.title')}
            </div>
            <div style={{ fontSize: 13.5, lineHeight: 1.35, color: 'rgba(255,255,255,0.85)' }}>
              {t('installPrompt.tapBefore')}
              {t('installPrompt.tapBefore') ? ' ' : ''}
              <span aria-label="Share button" role="img" style={{ display: 'inline-block', transform: 'translateY(2px)' }}>
                <svg width="14" height="16" viewBox="0 0 14 16" fill="none" style={{ verticalAlign: 'middle' }}>
                  <path d="M7 1v9M3.5 4.5L7 1l3.5 3.5" stroke="#5BBFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                  <rect x="2" y="7" width="10" height="8" rx="1.5" stroke="#5BBFFF" strokeWidth="1.6"/>
                </svg>
              </span>{' '}
              {t('installPrompt.tapAfter')}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss install hint"
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.18)',
              color: 'rgba(255,255,255,0.85)',
              padding: '8px 14px',
              borderRadius: 10,
              fontFamily: 'Fredoka, system-ui',
              fontSize: 13.5,
              minHeight: 36,
              minWidth: 80,
              cursor: 'pointer',
            }}
          >
            {t('installPrompt.gotIt')}
          </button>
        </div>
      </div>
    </div>
  );
}
