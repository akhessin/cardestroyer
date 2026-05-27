import React, { useEffect, useState, useRef } from 'react';
import { useTranslation } from '../i18n/TranslationContext';
import { Wordmark } from './UIComponents';

// ============================================================================
// IntroAnimationV2 — photoreal Chiron intro animation (v2.2.18)
// ============================================================================
// Replaces the hand-crafted SVG (which the user rated horrible — misplaced
// wheels, no doors, tiny windows). Now uses /chiron-intro.png — a
// gemini-3.1-flash-image generated photoreal Bugatti Chiron in iconic
// two-tone blue racing livery, chroma-keyed to transparent background.
// Selected as best-of-9 candidates after multi-LLM judging (Gemini 3.1 Pro
// Preview + Gemini 3.5 Flash + Claude Opus 4.7 consensus).
//
// Animation:
//   - Car drives from RIGHT edge (off-screen) to CENTER over 1500ms with
//     expo.out easing — sharp brake-then-settle, mirrors real-car deceleration
//   - During drive-in: CSS filter: blur ramps from blur(8px) to blur(0px) to
//     simulate motion blur (modern luxury technique, replaces tacky speed lines)
//   - On arrival: brief suspension settle bounce (single damped ±5px on Y)
//   - Subtle light glint sweep across the body
//   - Wordmark fades in first, then car arrives, then "press to start" prompt
//
// After dismiss/failsafe: handleIntroComplete fires, menu mounts. The menu's
// hero car PNG is in 3/4 view; transition is a clean cut for now (smoother
// shared-element morph deferred since side-view → 3/4-view doesn't morph
// cleanly anyway).
// ============================================================================

const FAILSAFE_MS = 10000;
const MIN_DISPLAY_MS = 2500;

export default function IntroAnimationV2({ onComplete }) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState('driveIn');
  const [showPrompt, setShowPrompt] = useState(false);
  const completedRef = useRef(false);
  const startTimeRef = useRef(Date.now());

  // Ref pattern so failsafe useEffect runs ONCE on mount, not on every
  // re-render of App (handleIntroComplete is a useCallback that gets a
  // new reference whenever playerData updates).
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('settle'), 1500);
    const t2 = setTimeout(() => setPhase('idle'), 2100);
    const t3 = setTimeout(() => setShowPrompt(true), 2200);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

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
      {/* Soft road-grade glow under the car for grounding */}
      <div
        aria-hidden="true"
        className="absolute left-0 right-0 pointer-events-none"
        style={{
          bottom: '32%',
          height: '20%',
          background:
            'radial-gradient(ellipse 50% 30% at 50% 80%, rgba(120,170,255,0.10) 0%, rgba(0,0,0,0) 70%)',
        }}
      />

      {/* Wordmark — fades in first */}
      <div className="intro-wordmark-enter relative z-10 mb-2 md:mb-4">
        <Wordmark size="lg" />
      </div>

      {/* Hero car — photoreal Chiron PNG, drives in from the right.
          Outer wrapper handles the X translate + Y settle bounce.
          Inner wrapper handles the motion-blur ramp (separate layer so
          the parked state stays pixel-perfect crisp). */}
      <div
        className={`relative z-20 mt-4 md:mt-8 w-[88vw] sm:w-[78vw] max-w-[680px] ${
          phase === 'driveIn' ? 'intro-car-drive-in' :
          phase === 'settle' ? 'intro-car-settle intro-camera-shake' :
          'intro-car-idle'
        }`}
        style={{ willChange: 'transform' }}
      >
        <div
          className={`relative w-full ${
            phase === 'driveIn' ? 'intro-motion-blur' : ''
          }`}
          style={{ willChange: 'filter' }}
        >
          <img
            src="/chiron-intro.png"
            alt="Bugatti Chiron — the hero vehicle"
            className="block w-full h-auto select-none pointer-events-none"
            draggable={false}
            style={{
              imageRendering: '-webkit-optimize-contrast',
              filter:
                'drop-shadow(0 8px 16px rgba(0,0,0,0.45)) drop-shadow(0 16px 30px rgba(0,0,0,0.35)) drop-shadow(0 0 32px rgba(80,140,255,0.18))',
            }}
          />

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
