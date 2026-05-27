import React, { useEffect, useState, useRef } from 'react';
import { useTranslation } from '../i18n/TranslationContext';
import { Wordmark } from './UIComponents';
import BugattiSVG from './BugattiSVG';

// ============================================================================
// IntroAnimationV2 — vector-based intro animation (v2.2.17)
// ============================================================================
// Uses inline SVG (BugattiSVG) instead of PNGs so we get:
//   - Crisp at any scale (no aliasing / blur during transform)
//   - Wheels are <g> elements that rotate independently via CSS
//   - No checkerboard / alpha artifacts
//
// Choreography (per 2026 web car-animation research — GSAP/Awwwards):
//   - Body translates from right edge (110vw) → center (0) over 1500ms
//     with expo.out easing (cubic-bezier 0.14, 1, 0.34, 1) — sharp brake
//   - Wheels spin at constant fast rate during transit (~375 RPM), then
//     decel to stop during the settle phase
//   - Suspension settle: single damped ±5px Y bounce on arrival
//   - Light glint sweep across body during brake
//   - Camera shake for 300ms on impact
// ============================================================================

const FAILSAFE_MS = 10000;
const MIN_DISPLAY_MS = 2500;

export default function IntroAnimationV2({ onComplete }) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState('driveIn');
  const [showPrompt, setShowPrompt] = useState(false);
  const completedRef = useRef(false);
  const startTimeRef = useRef(Date.now());

  // Ref pattern: onComplete is a useCallback in App.jsx and its reference
  // changes whenever playerData updates. If we put onComplete in a useEffect
  // dep array directly, the failsafe timer reschedules constantly and never
  // fires cleanly. Mirror onComplete into a ref so effects can run ONCE.
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  // Phase orchestration
  useEffect(() => {
    const t1 = setTimeout(() => setPhase('settle'), 1500);
    const t2 = setTimeout(() => setPhase('idle'), 2100);
    const t3 = setTimeout(() => setShowPrompt(true), 2200);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  // Failsafe — fires once 10s after mount (uses ref so re-renders of App
  // don't reset the timer via dep-array shenanigans).
  useEffect(() => {
    const fs = setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
    }, FAILSAFE_MS);
    return () => clearTimeout(fs);
  }, []);

  const dismiss = () => {
    const elapsed = Date.now() - startTimeRef.current;
    if (elapsed < MIN_DISPLAY_MS) return;
    if (completedRef.current) return;
    completedRef.current = true;
    setPhase('exit');
    setTimeout(() => onCompleteRef.current?.(), 80);
  };

  useEffect(() => {
    const onKey = () => dismiss();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="fixed inset-0 z-[9999] w-full h-full bg-gradient-to-b from-[#0F0F0F] via-[#1A1C2E] to-[#2C2E3E] flex flex-col items-center justify-center overflow-hidden cursor-pointer select-none"
      style={{ touchAction: 'none' }}
      role="presentation"
      aria-label="Intro animation. Tap or press any key to continue."
      onClick={dismiss}
      onTouchStart={dismiss}
    >
      {/* Subtle ground glow */}
      <div
        aria-hidden="true"
        className="absolute left-0 right-0 pointer-events-none"
        style={{
          bottom: '28%',
          height: '40%',
          background:
            'radial-gradient(ellipse 60% 30% at 50% 80%, rgba(120,170,255,0.08) 0%, rgba(0,0,0,0) 70%)',
        }}
      />

      {/* Wordmark — center stage */}
      <div className="intro-wordmark-enter relative z-10 mb-2 md:mb-4">
        <Wordmark size="lg" />
      </div>

      {/* Hero car wrapper — drives in from the right, settles. */}
      <div
        className={`relative z-20 mt-4 md:mt-8 w-[88vw] sm:w-[78vw] max-w-[680px] ${
          phase === 'driveIn' ? 'intro-car-drive-in' :
          phase === 'settle' ? 'intro-car-settle intro-camera-shake' :
          'intro-car-idle'
        }`}
        style={{ willChange: 'transform' }}
      >
        <div className="relative w-full">
          {/* The SVG car — wheels rotate independently via CSS rules below
              that target [data-wheel="front"] and [data-wheel="rear"] which
              we apply by wrapping/adding to BugattiSVG's wheel groups. */}
          <BugattiSVG
            className={`w-full h-auto block intro-svg-car ${
              phase === 'driveIn' ? 'intro-svg-spin-fast' :
              phase === 'settle' ? 'intro-svg-spin-decel' : ''
            }`}
          />

          {/* Light glint sweep — fires once on settle phase */}
          {phase === 'settle' && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none overflow-hidden"
            >
              <div className="intro-light-glint" />
            </div>
          )}
        </div>
      </div>

      {/* Tap-to-start prompt */}
      <div
        className={`absolute bottom-[10%] left-1/2 -translate-x-1/2 z-30 transition-all duration-400 pointer-events-none ${
          showPrompt ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
        }`}
      >
        <div className="bg-black/45 backdrop-blur-sm px-5 py-2.5 rounded-full ring-1 ring-white/15">
          <p className="text-white/90 text-sm md:text-base font-fredoka font-semibold whitespace-nowrap">
            {t('intro.pressToStart') || 'Press any key to start'}
          </p>
        </div>
      </div>
    </div>
  );
}
