import React, { useEffect, useRef, useState, useMemo } from 'react';

/**
 * v1.9.0 E3 — Zone Intro cinematic.
 *
 * Plays a ~3-second cinematic before the first level of each themed zone
 * (levels 1, 6, 11, 16, 21, 26, 31, 36, 41, 46). One flexible component;
 * 10 theme configs drive the visual.
 *
 * Architecture (per Gemini 3.1 Pro Preview's review):
 *   - Mounted as overlay ON TOP of GameCanvas which is initializing behind
 *     it — no transition freeze when the intro ends
 *   - 700ms skip-lockout to avoid double-tap dismissals
 *   - Auto-completes at max(duration, gameReady)
 *   - localStorage flag `cd_seen_zone_<id>` so each zone plays exactly once
 *     per device (until reset)
 *   - NO lucide hero icons — typography + dramatic particles + theme-tinted
 *     gradient is the visual feast (Pro's note: "Lucide icons as hero
 *     graphics will look cheap")
 *
 * Skip handlers: tap / click / space / esc / any key after lockout
 */

// ZONE CONFIGS — 10 entries
const ZONE_CONFIGS = {
  cityLights: {
    name: 'City Lights',
    tagline: 'Where the night never sleeps',
    gradient: 'linear-gradient(180deg, #ff7e5f 0%, #765285 35%, #1a0033 100%)',
    accent: '#ffd86b',
    particle: 'cityNeon',
  },
  sandstorms: {
    name: 'Desert Adventures',
    tagline: 'Embrace the storm',
    gradient: 'linear-gradient(180deg, #ffb347 0%, #ff8c42 40%, #4a2a1a 100%)',
    accent: '#fff4c2',
    particle: 'sand',
  },
  iceWorld: {
    name: 'Ice World',
    tagline: 'Brave the blizzard',
    gradient: 'linear-gradient(180deg, #d4ecff 0%, #6ab1e0 45%, #1a3a5e 100%)',
    accent: '#ffffff',
    particle: 'snow',
  },
  neonCity: {
    name: 'Neon City',
    tagline: 'Welcome to 2099',
    gradient: 'linear-gradient(180deg, #ff4dff 0%, #6a2bff 45%, #14002a 100%)',
    accent: '#fbff00',
    particle: 'cyberRain',
  },
  industrialDistrict: {
    name: 'Industrial District',
    tagline: 'Where steel meets speed',
    gradient: 'linear-gradient(180deg, #c97a3a 0%, #5a3e2a 45%, #1a1410 100%)',
    accent: '#ff9333',
    particle: 'spark',
  },
  wasteland: {
    name: 'Wasteland',
    tagline: 'Drive. Survive.',
    gradient: 'linear-gradient(180deg, #c44a2a 0%, #5e1e0c 50%, #1c0a04 100%)',
    accent: '#ff7a45',
    particle: 'dust',
  },
  volcanicZone: {
    name: 'Volcanic Zone',
    tagline: 'Fire below, fury ahead',
    gradient: 'linear-gradient(180deg, #ff5500 0%, #8a1500 50%, #200500 100%)',
    accent: '#ffeb3b',
    particle: 'ember',
  },
  coastalParadise: {
    name: 'Coastal Paradise',
    tagline: 'Salt, sun, and speed',
    gradient: 'linear-gradient(180deg, #7ee3f4 0%, #2a7fb5 50%, #0a2d4a 100%)',
    accent: '#fff4a3',
    particle: 'wave',
  },
  cosmicNebula: {
    name: 'Cosmic Nebula',
    tagline: 'Beyond the horizon',
    gradient: 'linear-gradient(180deg, #4a1a8a 0%, #1a0a4a 50%, #02001a 100%)',
    accent: '#c9a0ff',
    particle: 'warp',
  },
  enchantedForest: {
    name: 'Enchanted Forest',
    tagline: 'Magic in motion',
    gradient: 'linear-gradient(180deg, #6a3aa6 0%, #1f5a3e 50%, #0a1a0e 100%)',
    accent: '#c5f7ff',
    particle: 'firefly',
  },
};

// Map level number → zoneId (returns null for non-zone-entry levels)
export const zoneIdForLevel = (level) => {
  const map = {
    1: 'cityLights',
    6: 'sandstorms',
    11: 'iceWorld',
    16: 'neonCity',
    21: 'industrialDistrict',
    26: 'wasteland',
    31: 'volcanicZone',
    36: 'coastalParadise',
    41: 'cosmicNebula',
    46: 'enchantedForest',
  };
  return map[level] || null;
};

const SEEN_KEY = (zoneId) => `cd_seen_zone_${zoneId}`;
export const hasSeenZone = (zoneId) => {
  try { return typeof localStorage !== 'undefined' && localStorage.getItem(SEEN_KEY(zoneId)) === '1'; }
  catch { return false; }
};
export const markZoneSeen = (zoneId) => {
  try { localStorage.setItem(SEEN_KEY(zoneId), '1'); } catch {}
};

// Theme-specific particle render functions
const drawParticles = (ctx, type, particles, w, h, t, accent) => {
  switch (type) {
    case 'snow':
      particles.forEach(p => {
        p.y += p.vy;
        p.x += Math.sin(t / 800 + p.seed) * 0.6;
        if (p.y > h + 5) { p.y = -5; p.x = Math.random() * w; }
        ctx.fillStyle = `rgba(255,255,255,${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    case 'sand':
      particles.forEach(p => {
        p.x += p.vx;
        p.y += Math.sin(t / 600 + p.seed) * 0.5;
        if (p.x > w + 10) p.x = -10;
        ctx.fillStyle = `rgba(255,210,150,${p.alpha})`;
        ctx.fillRect(p.x, p.y, p.size, p.size * 0.5);
      });
      break;
    case 'ember':
      particles.forEach(p => {
        p.y -= p.vy;
        p.x += Math.sin(t / 400 + p.seed) * 0.8;
        if (p.y < -10) { p.y = h + 5; p.x = Math.random() * w; }
        const hue = 30 + Math.sin(t / 300 + p.seed) * 12;
        ctx.fillStyle = `hsla(${hue}, 95%, ${50 + (p.size > 2 ? 15 : 0)}%, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    case 'cyberRain':
      particles.forEach(p => {
        p.y += p.vy;
        if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
        ctx.strokeStyle = `rgba(255,77,255,${p.alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y + p.size * 8);
        ctx.stroke();
      });
      break;
    case 'cityNeon':
      particles.forEach(p => {
        p.y += p.vy;
        if (p.y > h + 5) { p.y = -5; p.x = Math.random() * w; }
        ctx.fillStyle = `hsla(${p.hue}, 95%, 65%, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    case 'dust':
      particles.forEach(p => {
        p.x += p.vx;
        p.y += Math.sin(t / 700 + p.seed) * 0.4;
        if (p.x > w + 30) { p.x = -30; p.y = Math.random() * h; }
        ctx.fillStyle = `rgba(160,100,60,${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    case 'spark':
      particles.forEach(p => {
        p.y -= p.vy;
        p.x += p.vx;
        if (p.y < -5 || p.x < -5 || p.x > w + 5) { p.y = h + 5; p.x = Math.random() * w; }
        ctx.fillStyle = `rgba(255,${140 + Math.sin(t / 100 + p.seed) * 60},80,${p.alpha})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      break;
    case 'wave':
      particles.forEach(p => {
        p.x += p.vx;
        p.y = h * 0.7 + Math.sin((p.x + t / 80) / 60) * 14;
        if (p.x > w + 20) p.x = -20;
        ctx.fillStyle = `rgba(255,255,255,${p.alpha * 0.85})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    case 'warp':
      particles.forEach(p => {
        const speed = p.vy * (1 + p.z * 4);
        p.y += speed;
        if (p.y > h + 20) { p.y = -10; p.z = Math.random(); p.x = Math.random() * w; }
        ctx.strokeStyle = `rgba(${180 + p.z * 75},${180 + p.z * 75},255,${0.3 + p.z * 0.7})`;
        ctx.lineWidth = 0.5 + p.z * 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y + p.z * 30 + 6);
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
        const flicker = (Math.sin(t / 200 + p.seed * 3) + 1) / 2;
        ctx.fillStyle = `rgba(180,255,200,${p.alpha * (0.5 + flicker * 0.5)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.6 + flicker * 0.4), 0, Math.PI * 2);
        ctx.fill();
        // halo
        ctx.fillStyle = `rgba(180,255,200,${p.alpha * 0.15 * flicker})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    default:
      break;
  }
};

const initParticles = (type, w, h) => {
  const count = type === 'warp' ? 90 : type === 'cyberRain' ? 60 : 70;
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 2 + (type === 'sand' ? 1.5 : 0) + (type === 'dust' ? 0.8 : 0),
      vy: type === 'ember' || type === 'spark' ? 0.6 + Math.random() * 1.2 :
          type === 'snow' ? 0.5 + Math.random() * 1 :
          type === 'cyberRain' ? 6 + Math.random() * 4 :
          type === 'warp' ? 4 + Math.random() * 3 :
          type === 'wave' ? 0 :
          1 + Math.random() * 2,
      size: 1 + Math.random() * 2.5,
      alpha: 0.35 + Math.random() * 0.6,
      hue: 200 + Math.random() * 160, // for cityNeon
      seed: Math.random() * 100,
      z: Math.random(),
    });
  }
  return out;
};

export default function ZoneIntro({ zoneId, duration = 3200, onComplete, gameReadyRef }) {
  const config = ZONE_CONFIGS[zoneId];
  const canvasRef = useRef(null);
  const completedRef = useRef(false);
  const mountedAtRef = useRef(0);
  const [phase, setPhase] = useState('intro'); // 'intro' | 'leaving'

  const tryComplete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setPhase('leaving');
    setTimeout(() => {
      onComplete?.();
    }, 380); // match fade-out animation
  };

  // Skip handlers (with 700ms lockout per Gemini Pro feedback)
  useEffect(() => {
    if (!config) return;
    mountedAtRef.current = performance.now();
    const handler = (e) => {
      const elapsed = performance.now() - mountedAtRef.current;
      if (elapsed < 700) return; // skip-lockout
      tryComplete();
    };
    window.addEventListener('keydown', handler);
    window.addEventListener('touchstart', handler);
    window.addEventListener('mousedown', handler);
    // Auto-advance after duration (and game ready if signal provided)
    const id = setTimeout(() => {
      // If gameReadyRef supplied + not ready yet, give it 800ms more
      if (gameReadyRef && gameReadyRef.current === false) {
        setTimeout(tryComplete, 800);
      } else {
        tryComplete();
      }
    }, duration);
    return () => {
      window.removeEventListener('keydown', handler);
      window.removeEventListener('touchstart', handler);
      window.removeEventListener('mousedown', handler);
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoneId]);

  // Canvas particle loop
  useEffect(() => {
    if (!config) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let particles = initParticles(config.particle, window.innerWidth, window.innerHeight);
    let raf;
    const startedAt = performance.now();

    const loop = (now) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      drawParticles(ctx, config.particle, particles, w, h, now - startedAt, config.accent);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [zoneId]);

  if (!config) return null;

  return (
    <div
      role="dialog"
      aria-label={`Entering ${config.name}`}
      className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-auto"
      style={{
        background: config.gradient,
        opacity: phase === 'leaving' ? 0 : 1,
        transition: 'opacity 380ms cubic-bezier(0.4, 0, 0.2, 1)',
        cursor: 'pointer',
      }}
    >
      {/* Particle layer */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" aria-hidden="true" />

      {/* Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)',
        }}
      />

      {/* Title block */}
      <div className="relative z-10 text-center px-6 max-w-4xl">
        <p
          className="text-sm sm:text-base uppercase tracking-[0.4em] mb-4 sm:mb-6"
          style={{
            color: config.accent,
            textShadow: '0 0 16px rgba(0,0,0,0.7)',
            animation: 'zoneIntroSubtitle 900ms cubic-bezier(0.22, 1, 0.36, 1) 100ms both',
            opacity: 0.92,
          }}
        >
          Zone
        </p>
        <h1
          className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-black leading-none"
          style={{
            fontFamily: "'Bungee', system-ui, sans-serif",
            letterSpacing: '0.02em',
            color: '#fff',
            textShadow:
              `0 4px 30px rgba(0,0,0,0.75), 0 0 40px ${config.accent}88, 0 0 80px ${config.accent}44`,
            animation: 'zoneIntroTitle 1100ms cubic-bezier(0.22, 1, 0.36, 1) 250ms both',
          }}
        >
          {config.name}
        </h1>
        <p
          className="mt-6 sm:mt-8 text-lg sm:text-2xl italic"
          style={{
            color: 'rgba(255,255,255,0.92)',
            textShadow: '0 2px 16px rgba(0,0,0,0.7)',
            fontFamily: "'Fredoka', system-ui, sans-serif",
            animation: 'zoneIntroTagline 1100ms cubic-bezier(0.22, 1, 0.36, 1) 700ms both',
          }}
        >
          {config.tagline}
        </p>
      </div>

      {/* Skip hint at the bottom */}
      <div
        className="absolute bottom-8 sm:bottom-12 left-1/2 -translate-x-1/2 text-xs sm:text-sm uppercase tracking-widest"
        style={{
          color: 'rgba(255,255,255,0.5)',
          textShadow: '0 1px 6px rgba(0,0,0,0.7)',
          animation: 'zoneIntroSkipHint 600ms ease 1500ms both',
        }}
      >
        Tap to skip
      </div>

      <style>{`
        @keyframes zoneIntroSubtitle {
          from { opacity: 0; transform: translateY(-14px); }
          to   { opacity: 0.92; transform: translateY(0); }
        }
        @keyframes zoneIntroTitle {
          0%   { opacity: 0; transform: scale(0.5) translateY(40px); letter-spacing: -0.1em; }
          60%  { opacity: 1; transform: scale(1.08) translateY(0); letter-spacing: 0.05em; }
          100% { opacity: 1; transform: scale(1); letter-spacing: 0.02em; }
        }
        @keyframes zoneIntroTagline {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes zoneIntroSkipHint {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
