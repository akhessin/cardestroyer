import React, { useEffect, useRef, useState } from 'react';

/**
 * v1.9.0 G3 — Cinematic Zone Intro v2.
 *
 * Built per Gemini 3.1 Pro Preview's critique of v1:
 *   1. Tighter pacing — title slam at 1.5s, not 3.5s
 *   2. Compress to ~6s (was 7.5s — felt too long)
 *   3. Hero key-art per zone (1280×714 JPEG, 90-250 KB each), NOT flat gradient
 *   4. Pseudo-parallax: bg Ken Burns + foreground vignette at different rates
 *   5. Theme-specific particle physics (not just color)
 *   6. text-shadow for glow (avoid filter:blur — kills iPhone GPU)
 *   7. will-change: transform + translateZ(0) on the bg img
 *   8. Light flare sweep (radial gradient that translates)
 *
 * Choreography (6s total, skippable after 500ms lockout):
 *   0.0–0.6s   black → hero fade-in (scale 1.10 → 1.05)
 *   0.4–1.0s   Particle layer starts; lens flare sweeps across
 *   0.9–1.3s   "Zone" label fades in
 *   1.3–2.0s   ZONE NAME slams in (scale 0.4 → 1.18 → 1.0, glow burst)
 *   2.0–3.0s   Tagline writes in
 *   3.0–5.0s   Hold + slow Ken Burns continues + light flare pulses
 *   5.0–6.0s   Fade to black, onComplete fires at 6.0s
 */

// VISUAL CONFIGS — name/tagline come from i18n (zones.* keys in locales).
// Particle type drives the canvas overlay physics.
const ZONE_CONFIGS = {
  cityLights:         { particle: 'cityNeon', accent: '#ffd86b', flare: 'rgba(255,180,80,0.55)',  fallback: 'linear-gradient(180deg,#ff7e5f 0%,#765285 35%,#1a0033 100%)' },
  sandstorms:         { particle: 'sand',     accent: '#fff4c2', flare: 'rgba(255,210,120,0.55)', fallback: 'linear-gradient(180deg,#ffb347 0%,#ff8c42 40%,#4a2a1a 100%)' },
  iceWorld:           { particle: 'snow',     accent: '#cfeaff', flare: 'rgba(180,230,255,0.5)',  fallback: 'linear-gradient(180deg,#d4ecff 0%,#6ab1e0 45%,#1a3a5e 100%)' },
  neonCity:           { particle: 'cyberRain',accent: '#ff4dff', flare: 'rgba(255,80,200,0.55)',  fallback: 'linear-gradient(180deg,#ff4dff 0%,#6a2bff 45%,#14002a 100%)' },
  industrialDistrict: { particle: 'spark',    accent: '#ff9333', flare: 'rgba(255,140,40,0.55)',  fallback: 'linear-gradient(180deg,#c97a3a 0%,#5a3e2a 45%,#1a1410 100%)' },
  wasteland:          { particle: 'dust',     accent: '#ff7a45', flare: 'rgba(255,100,50,0.4)',   fallback: 'linear-gradient(180deg,#c44a2a 0%,#5e1e0c 50%,#1c0a04 100%)' },
  volcanicZone:       { particle: 'ember',    accent: '#ffeb3b', flare: 'rgba(255,140,40,0.7)',   fallback: 'linear-gradient(180deg,#ff5500 0%,#8a1500 50%,#200500 100%)' },
  coastalParadise:    { particle: 'wave',     accent: '#fff4a3', flare: 'rgba(255,230,140,0.45)', fallback: 'linear-gradient(180deg,#7ee3f4 0%,#2a7fb5 50%,#0a2d4a 100%)' },
  cosmicNebula:       { particle: 'warp',     accent: '#c9a0ff', flare: 'rgba(200,160,255,0.55)', fallback: 'linear-gradient(180deg,#4a1a8a 0%,#1a0a4a 50%,#02001a 100%)' },
  enchantedForest:    { particle: 'firefly',  accent: '#c5f7ff', flare: 'rgba(180,255,200,0.45)', fallback: 'linear-gradient(180deg,#6a3aa6 0%,#1f5a3e 50%,#0a1a0e 100%)' },
};

export const zoneIdForLevel = (level) => {
  const map = { 1: 'cityLights', 6: 'sandstorms', 11: 'iceWorld', 16: 'neonCity', 21: 'industrialDistrict', 26: 'wasteland', 31: 'volcanicZone', 36: 'coastalParadise', 41: 'cosmicNebula', 46: 'enchantedForest' };
  return map[level] || null;
};
const SEEN_KEY = (zoneId) => `cd_seen_zone_${zoneId}`;
export const hasSeenZone = (zoneId) => { try { return typeof localStorage !== 'undefined' && localStorage.getItem(SEEN_KEY(zoneId)) === '1'; } catch { return false; } };
export const markZoneSeen = (zoneId) => { try { localStorage.setItem(SEEN_KEY(zoneId), '1'); } catch {} };

// Per-zone particle physics (Gemini Pro: "ice should drive horizontally, embers
// should meander upward — vary the motion, not just the color")
const initParticles = (type, w, h) => {
  const COUNT = type === 'warp' ? 95 : type === 'cyberRain' ? 70 : 75;
  const out = [];
  for (let i = 0; i < COUNT; i++) {
    out.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (type === 'sand' ? 2 + Math.random() * 1.5 :
           type === 'snow' ? -1 - Math.random() * 1.2 : // driving horizontally
           type === 'dust' ? 1 + Math.random() * 1.2 :
           type === 'wave' ? 1.2 + Math.random() * 0.6 :
           (Math.random() - 0.5) * 1.4),
      vy: (type === 'snow' ? 0.5 + Math.random() * 0.8 :
           type === 'ember' ? -0.8 - Math.random() * 1.4 : // upward
           type === 'spark' ? -1.2 - Math.random() * 1.8 :
           type === 'cyberRain' ? 7 + Math.random() * 4 :
           type === 'warp' ? 5 + Math.random() * 3 :
           type === 'wave' ? 0 : 0.6 + Math.random() * 1.4),
      size: 1 + Math.random() * 2.8,
      alpha: 0.45 + Math.random() * 0.5,
      hue: 200 + Math.random() * 160,
      seed: Math.random() * 100,
      z: Math.random(),
    });
  }
  return out;
};

const drawParticles = (ctx, type, particles, w, h, t) => {
  switch (type) {
    case 'snow':
      particles.forEach(p => {
        p.x += p.vx + Math.sin(t / 600 + p.seed) * 0.4;
        p.y += p.vy;
        if (p.y > h + 5) { p.y = -5; p.x = Math.random() * w; }
        if (p.x < -5) { p.x = w + 5; p.y = Math.random() * h; }
        ctx.fillStyle = `rgba(255,255,255,${p.alpha})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      });
      break;
    case 'sand':
      particles.forEach(p => {
        p.x += p.vx;
        p.y += Math.sin(t / 500 + p.seed) * 0.6;
        if (p.x > w + 10) p.x = -10;
        ctx.fillStyle = `rgba(255,210,150,${p.alpha})`;
        ctx.fillRect(p.x, p.y, p.size * 1.5, p.size * 0.45);
      });
      break;
    case 'ember':
      particles.forEach(p => {
        p.y += p.vy;
        p.x += Math.sin(t / 350 + p.seed) * 0.9;
        if (p.y < -10) { p.y = h + 5; p.x = Math.random() * w; }
        const flick = (Math.sin(t / 150 + p.seed * 2) + 1) / 2;
        const hue = 25 + flick * 18;
        ctx.fillStyle = `hsla(${hue},95%,${55 + flick * 12}%,${p.alpha})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      });
      break;
    case 'cyberRain':
      particles.forEach(p => {
        p.y += p.vy;
        if (p.y > h + 30) { p.y = -30; p.x = Math.random() * w; }
        ctx.strokeStyle = `rgba(255,77,255,${p.alpha})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y + p.size * 9);
        ctx.stroke();
      });
      break;
    case 'cityNeon':
      particles.forEach(p => {
        p.y += p.vy;
        if (p.y > h + 5) { p.y = -5; p.x = Math.random() * w; }
        ctx.fillStyle = `hsla(${p.hue},95%,65%,${p.alpha})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      });
      break;
    case 'dust':
      particles.forEach(p => {
        p.x += p.vx;
        p.y += Math.sin(t / 700 + p.seed) * 0.5;
        if (p.x > w + 30) { p.x = -30; p.y = Math.random() * h; }
        ctx.fillStyle = `rgba(190,130,90,${p.alpha})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      });
      break;
    case 'spark':
      particles.forEach(p => {
        p.y += p.vy;
        p.x += p.vx;
        if (p.y < -5 || p.x < -5 || p.x > w + 5) { p.y = h + 5; p.x = Math.random() * w; }
        ctx.fillStyle = `rgba(255,${150 + Math.sin(t / 80 + p.seed) * 60},70,${p.alpha})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      break;
    case 'wave':
      particles.forEach(p => {
        p.x += p.vx;
        p.y = h * 0.72 + Math.sin((p.x + t / 70) / 55) * 16;
        if (p.x > w + 20) p.x = -20;
        ctx.fillStyle = `rgba(255,255,255,${p.alpha * 0.85})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      });
      break;
    case 'warp':
      particles.forEach(p => {
        const speed = p.vy * (1 + p.z * 4);
        p.y += speed;
        if (p.y > h + 20) { p.y = -10; p.z = Math.random(); p.x = Math.random() * w; }
        ctx.strokeStyle = `rgba(${190 + p.z * 65},${170 + p.z * 85},255,${0.3 + p.z * 0.7})`;
        ctx.lineWidth = 0.6 + p.z * 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y + p.z * 32 + 6);
        ctx.stroke();
      });
      break;
    case 'firefly':
      particles.forEach(p => {
        p.x += Math.sin(t / 800 + p.seed) * 0.7;
        p.y += Math.cos(t / 600 + p.seed * 1.3) * 0.5;
        if (p.x > w) p.x = 0;
        if (p.x < 0) p.x = w;
        if (p.y > h) p.y = 0;
        if (p.y < 0) p.y = h;
        const fl = (Math.sin(t / 200 + p.seed * 3) + 1) / 2;
        ctx.fillStyle = `rgba(190,255,210,${p.alpha * (0.4 + fl * 0.6)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + fl * 0.5), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(190,255,210,${p.alpha * 0.15 * fl})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 3.2, 0, Math.PI * 2); ctx.fill();
      });
      break;
    default: break;
  }
};

export default function ZoneIntro({ zoneId, duration = 6000, onComplete, t }) {
  const config = ZONE_CONFIGS[zoneId];
  const canvasRef = useRef(null);
  const completedRef = useRef(false);
  const mountedAtRef = useRef(0);
  const [phase, setPhase] = useState('intro');

  const zoneName = (t && t(`zones.${zoneId}.name`)) || zoneId;
  const zoneTagline = (t && t(`zones.${zoneId}.tagline`)) || '';
  const labelZone = (t && t('zones.zoneLabel')) || 'Zone';
  const labelSkip = (t && t('zones.skipHint')) || 'Tap to skip';
  const heroSrc = `/zone-heros/${zoneId}.jpg`;

  // v2.0: length-aware title sizing so long translations fit on every screen.
  // German "Wüstenabenteuer" (15), French "Lumières de la ville" (20), Greek
  // "Παραθαλάσσιος παράδεισος" (24) — all overflowed the original text-9xl ramp.
  // Sample sizes are picked so the longest seen string still fits in 90vw on a
  // 360px phone (Bungee average char-width ≈ 0.72em). CJK (zh/ja) has 2-7
  // chars and falls back to the system CJK font, so it gets the largest tier.
  const titleLen = (zoneName || '').length;
  const titleSizeClass =
    titleLen <= 8  ? 'text-6xl sm:text-7xl md:text-8xl lg:text-9xl' :
    titleLen <= 12 ? 'text-5xl sm:text-6xl md:text-7xl lg:text-8xl' :
    titleLen <= 17 ? 'text-4xl sm:text-5xl md:text-6xl lg:text-7xl' :
    titleLen <= 22 ? 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl' :
                     'text-[26px] sm:text-3xl md:text-4xl lg:text-5xl';

  const tryComplete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setPhase('leaving');
    setTimeout(() => onComplete?.(), 480);
  };

  useEffect(() => {
    if (!config) return;
    mountedAtRef.current = performance.now();
    const handler = () => {
      const elapsed = performance.now() - mountedAtRef.current;
      if (elapsed < 500) return; // skip-lockout
      tryComplete();
    };
    window.addEventListener('keydown', handler);
    window.addEventListener('touchstart', handler);
    window.addEventListener('mousedown', handler);
    const autoId = setTimeout(tryComplete, duration);
    return () => {
      window.removeEventListener('keydown', handler);
      window.removeEventListener('touchstart', handler);
      window.removeEventListener('mousedown', handler);
      clearTimeout(autoId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoneId]);

  useEffect(() => {
    if (!config) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const w = window.innerWidth, h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    let particles = initParticles(config.particle, window.innerWidth, window.innerHeight);
    let raf;
    const start = performance.now();
    const loop = (now) => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      drawParticles(ctx, config.particle, particles, w, h, now - start);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [zoneId]);

  if (!config) return null;

  return (
    <div
      role="dialog"
      aria-label={`Entering ${zoneName}`}
      className="fixed inset-0 z-[100] overflow-hidden pointer-events-auto"
      style={{
        background: '#000',
        opacity: phase === 'leaving' ? 0 : 1,
        transition: 'opacity 480ms cubic-bezier(0.4, 0, 0.2, 1)',
        cursor: 'pointer',
      }}
    >
      {/* Hero key-art background with Ken Burns slow zoom-in
          will-change: transform + translateZ(0) — Gemini Pro perf hint */}
      <div
        className="absolute inset-0"
        style={{
          background: config.fallback,
          willChange: 'transform',
          animation: 'zoneIntroBg 6000ms cubic-bezier(0.22, 1, 0.36, 1) both',
        }}
      >
        <img
          src={heroSrc}
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover"
          style={{
            willChange: 'transform, opacity',
            transform: 'translateZ(0)',
            animation: 'zoneIntroHero 6000ms cubic-bezier(0.22, 1, 0.36, 1) both',
          }}
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
      </div>

      {/* Color-grade overlay: gives the zone a unified mood + helps text legibility */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse at center, rgba(0,0,0,0.25) 30%, rgba(0,0,0,0.78) 100%)`,
          animation: 'zoneIntroVignette 6000ms ease both',
        }}
      />

      {/* Light flare sweep — radial gradient that translates diagonally */}
      <div
        className="absolute -inset-1/3 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse 30% 60% at 20% 50%, ${config.flare} 0%, transparent 70%)`,
          willChange: 'transform, opacity',
          animation: 'zoneIntroFlare 3200ms cubic-bezier(0.4, 0, 0.2, 1) 600ms both',
        }}
      />

      {/* Particle layer — canvas, theme-physics */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />

      {/* Title block — multi-stage choreography */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center text-center px-6">
        <p
          className="text-sm sm:text-base uppercase tracking-[0.4em] mb-2 sm:mb-3"
          style={{
            color: config.accent,
            textShadow: `0 0 24px rgba(0,0,0,0.95), 0 0 14px ${config.accent}99`,
            animation: 'zoneIntroLabel 700ms cubic-bezier(0.22, 1, 0.36, 1) 900ms both',
          }}
        >
          {labelZone}
        </p>
        <h1
          className={`${titleSizeClass} font-black leading-[0.95] max-w-[92vw] break-words text-balance`}
          style={{
            fontFamily: "'Bungee', system-ui, sans-serif",
            letterSpacing: '0.02em',
            color: '#fff',
            textShadow: `0 6px 30px rgba(0,0,0,0.85), 0 0 50px ${config.accent}99, 0 0 100px ${config.accent}55`,
            willChange: 'transform, opacity',
            animation: 'zoneIntroTitleSlam 900ms cubic-bezier(0.16, 1, 0.3, 1) 1300ms both',
          }}
        >
          {zoneName}
        </h1>
        <p
          className="mt-6 sm:mt-8 text-lg sm:text-2xl md:text-3xl italic max-w-[80vw]"
          style={{
            color: 'rgba(255,255,255,0.96)',
            textShadow: `0 2px 20px rgba(0,0,0,0.95), 0 0 28px ${config.accent}66`,
            fontFamily: "'Fredoka', system-ui, sans-serif",
            animation: 'zoneIntroTagline 1200ms cubic-bezier(0.22, 1, 0.36, 1) 2050ms both',
          }}
        >
          {zoneTagline}
        </p>
      </div>

      {/* Skip hint */}
      <div
        className="absolute bottom-6 sm:bottom-10 left-1/2 -translate-x-1/2 text-xs sm:text-sm uppercase tracking-widest"
        style={{
          color: 'rgba(255,255,255,0.55)',
          textShadow: '0 1px 10px rgba(0,0,0,0.85)',
          animation: 'zoneIntroSkipHint 600ms ease 3200ms both',
        }}
      >
        {labelSkip}
      </div>

      {/* Final fade-out band — gradient that intensifies in the last second */}
      <div
        className="absolute inset-0 pointer-events-none bg-black"
        style={{
          opacity: 0,
          animation: 'zoneIntroFinalFade 1200ms ease 4800ms both',
        }}
      />

      <style>{`
        @keyframes zoneIntroBg {
          0%   { transform: scale(1.10); }
          100% { transform: scale(1.03); }
        }
        @keyframes zoneIntroHero {
          0%   { opacity: 0; transform: scale(1.12) translateZ(0); filter: brightness(0.5); }
          14%  { opacity: 1; filter: brightness(1.0); }
          100% { opacity: 1; transform: scale(1.00) translateZ(0); filter: brightness(0.92); }
        }
        @keyframes zoneIntroVignette {
          0%   { opacity: 0; }
          14%  { opacity: 1; }
          100% { opacity: 1; }
        }
        @keyframes zoneIntroFlare {
          0%   { transform: translateX(-30%) rotate(-8deg); opacity: 0; }
          18%  { opacity: 0.9; }
          80%  { opacity: 0.65; }
          100% { transform: translateX(140%) rotate(-2deg); opacity: 0; }
        }
        @keyframes zoneIntroLabel {
          0%   { opacity: 0; transform: translateY(-14px); letter-spacing: 0.2em; }
          100% { opacity: 0.94; transform: translateY(0); letter-spacing: 0.4em; }
        }
        @keyframes zoneIntroTitleSlam {
          0%   { opacity: 0; transform: scale(0.32); letter-spacing: -0.15em; filter: blur(8px); }
          50%  { opacity: 1; transform: scale(1.18); letter-spacing: 0.06em; filter: blur(0); }
          75%  { transform: scale(0.97); }
          100% { transform: scale(1.0); letter-spacing: 0.02em; }
        }
        @keyframes zoneIntroTagline {
          0%   { opacity: 0; transform: translateY(20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes zoneIntroSkipHint {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes zoneIntroFinalFade {
          0%   { opacity: 0; }
          100% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
