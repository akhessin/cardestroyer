import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../i18n/TranslationContext';
import { AuroraBackground, SparkleField, AdvancedParticles } from './UIComponents';

// Timing
const ROAD_TRAVEL_MS = 3500;        // car drive duration (left edge to right edge)
const TITLE_REVEAL_OFFSET_MS = 800; // title appears partway through the drive
const PROMPT_OFFSET_MS = 600;       // prompt appears after title settles
const MIN_DURATION_MS = 3000;       // minimum time before user can skip
const TOTAL_DURATION_MS = 5500;     // auto-complete deadline

const IntroAnimation = ({ onComplete }) => {
  const { t } = useTranslation();
  const [carProgress, setCarProgress] = useState(0); // 0..1
  const [titleVisible, setTitleVisible] = useState(false);
  const [promptVisible, setPromptVisible] = useState(false);

  const startTimeRef = useRef(Date.now());
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const rafIdRef = useRef(null);

  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  const finish = () => {
    if (completedRef.current) return;
    if (Date.now() - startTimeRef.current < MIN_DURATION_MS) return;
    completedRef.current = true;
    if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    onCompleteRef.current?.();
  };

  // Animation loop — drives the car across, gates phase transitions
  useEffect(() => {
    const tick = () => {
      const elapsed = Date.now() - startTimeRef.current;
      setCarProgress(Math.min(elapsed / ROAD_TRAVEL_MS, 1));
      if (elapsed >= TITLE_REVEAL_OFFSET_MS) setTitleVisible(true);
      if (elapsed >= TITLE_REVEAL_OFFSET_MS + PROMPT_OFFSET_MS) setPromptVisible(true);
      if (elapsed >= TOTAL_DURATION_MS && !completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
        return;
      }
      rafIdRef.current = requestAnimationFrame(tick);
    };
    rafIdRef.current = requestAnimationFrame(tick);
    return () => { if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current); };
  }, []);

  // Skip on key press or touch (the container handles click)
  useEffect(() => {
    const onKey = () => finish();
    const onTouch = () => finish();
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onTouch);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onTouch);
    };
  }, []);

  let promptText = 'Press any key to start';
  try { promptText = t('intro.pressToStart') || promptText; } catch { /* i18n not ready */ }

  // Car translates from -100% (fully off-screen left) to +300% (off-screen right).
  // Range of 400% works because the car's width is ~1/3 of viewport, so 100% of
  // car-width corresponds to ~33% of viewport.
  const carTransform = `translate(${-100 + carProgress * 400}%, -50%)`;

  return (
    <div
      className="fixed inset-0 w-full h-screen bg-gradient-dark overflow-hidden cursor-pointer flex flex-col items-center justify-center"
      onClick={finish}
    >
      {/* Background layers — same primitives as the main menu */}
      <AuroraBackground intensity="medium" />
      <AdvancedParticles type="stars" count={60} color="rgba(255,255,255,0.6)" size="sm" speed="slow" />
      <SparkleField density="medium" color="rgba(255, 217, 61, 0.8)" />

      {/* Holographic grid overlay (matches menu) */}
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }}
      />

      {/* Title — same wordmark markup as the start screen */}
      <div
        className={`relative z-10 transition-all duration-1000 ${
          titleVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
        }`}
      >
        <h1 className="relative inline-block w-full text-center px-4">
          {/* Explosion glow */}
          <div className="absolute inset-0 -inset-x-8 -inset-y-4 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 md:w-64 md:h-64 bg-gradient-to-r from-red-600 via-orange-500 to-yellow-500 rounded-full blur-3xl opacity-40 animate-pulse" />
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 md:w-48 md:h-48 bg-white rounded-full blur-2xl opacity-20 animate-ping"
              style={{ animationDuration: '3s' }}
            />
          </div>

          {/* CAR — chrome */}
          <span
            className="relative block text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold leading-none"
            style={{
              fontFamily: "'Bungee', 'Press Start 2P', cursive",
              fontWeight: 700,
              background:
                'linear-gradient(180deg, #ffffff 0%, #f0f0f0 15%, #ffffff 30%, #e0e0e0 45%, #c0c0c0 60%, #a0a0a0 75%, #808080 90%, #606060 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              filter:
                'drop-shadow(0 2px 2px rgba(0,0,0,0.9)) drop-shadow(0 4px 4px rgba(0,0,0,0.7)) drop-shadow(0 6px 12px rgba(255,71,87,0.5)) drop-shadow(0 0 40px rgba(255,71,87,0.3))',
              transform: 'perspective(800px) rotateX(-10deg)',
              transformStyle: 'preserve-3d'
            }}
          >
            CAR
          </span>

          {/* DESTROYER — fire */}
          <span
            className="relative block text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-wide leading-none -mt-2 md:-mt-3"
            style={{
              fontFamily: "'Bungee', 'Press Start 2P', cursive",
              fontWeight: 700,
              background:
                'linear-gradient(90deg, #ff0000 0%, #ff3300 10%, #ff6600 20%, #ff9900 30%, #ffcc00 40%, #ffff00 50%, #ffcc00 60%, #ff9900 70%, #ff6600 80%, #ff3300 90%, #ff0000 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              backgroundSize: '200% 100%',
              animation: 'fireGradient 3s linear infinite',
              filter:
                'drop-shadow(0 2px 2px rgba(0,0,0,0.9)) drop-shadow(0 0 8px rgba(255,100,0,0.9)) drop-shadow(0 0 20px rgba(255,0,0,0.7)) drop-shadow(0 0 40px rgba(255,200,0,0.5))',
              transform: 'perspective(800px) rotateX(-10deg) scaleY(1.1)',
              transformStyle: 'preserve-3d',
              letterSpacing: '0.02em'
            }}
          >
            DESTROYER
          </span>

          {/* Speed lines & sparks */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div
              className="absolute left-0 top-1/2 w-full h-1 bg-gradient-to-r from-transparent via-yellow-400 to-transparent opacity-40 -translate-y-1/2"
              style={{ animation: 'slideRight 2s ease-out infinite' }}
            />
            <div
              className="absolute left-0 top-1/3 w-2/3 h-0.5 bg-gradient-to-r from-transparent to-orange-400 opacity-30"
              style={{ animation: 'slideRight 2.5s ease-out infinite', animationDelay: '0.5s' }}
            />
            <div
              className="absolute right-0 bottom-1/3 w-2/3 h-0.5 bg-gradient-to-l from-transparent to-red-400 opacity-30"
              style={{ animation: 'slideLeft 2.5s ease-out infinite', animationDelay: '1s' }}
            />
          </div>
        </h1>
      </div>

      {/* Road + driving Bugatti */}
      <div className="relative z-10 w-full mt-8 md:mt-12">
        <div
          className="relative w-full h-28 sm:h-32 md:h-40 overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, #2D2D2D 0%, #404040 50%, #2D2D2D 100%)',
            boxShadow: 'inset 0 12px 24px rgba(0,0,0,0.5), inset 0 -12px 24px rgba(0,0,0,0.5)'
          }}
        >
          {/* Dashed yellow centerline */}
          <div
            className="absolute left-0 right-0 top-1/2 h-1 -translate-y-1/2 opacity-95"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, #FFD93D 0%, #FFD93D 30%, transparent 30%, transparent 50%)',
              backgroundSize: '60px 100%'
            }}
          />

          {/* Bugatti driving across */}
          <img
            src="/car.png"
            alt="Mark's car"
            className="absolute left-0 top-1/2 w-1/3 max-w-[520px] h-auto pointer-events-none select-none"
            style={{
              transform: carTransform,
              filter: 'drop-shadow(0 18px 28px rgba(0,0,0,0.7))',
              willChange: 'transform'
            }}
            draggable={false}
          />
        </div>
      </div>

      {/* Skip prompt — glassmorphic pill */}
      <div
        className={`relative z-10 mt-8 md:mt-12 transition-opacity duration-700 ${
          promptVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="px-6 py-3 rounded-full border border-white/20 animate-pulse"
          style={{
            background: 'rgba(0,0,0,0.4)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)'
          }}
        >
          <span
            className="text-white text-sm md:text-base font-medium tracking-wide"
            style={{ fontFamily: "'Fredoka', sans-serif" }}
          >
            {promptText}
          </span>
        </div>
      </div>
    </div>
  );
};

export default IntroAnimation;
