import React, { useEffect, useRef, useState } from 'react';
import { Trophy, Star, Target, AlertTriangle, Coins, Sparkles } from 'lucide-react';

/**
 * v1.9.0 E2 — Premium Level Complete celebration card.
 *
 * Replaces the previous 2x2 stat grid with a more cinematic layout:
 *   • Trophy header with animated gold rays
 *   • 3 stars revealed in cascade (each pops in with a bounce + glow)
 *   • Hero stat: huge animated count-up of points earned
 *   • Secondary stat tiles for cars / bikes / coins
 *   • Weekly subtotal as understated divider
 *
 * NO share button (removed per user feedback). Buttons are owned by the
 * parent Modal; this component just renders the body.
 */

// Custom hook: count from 0 to target over `duration` ms using rAF.
function useCountUp(target, duration = 1100, delay = 0) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (typeof target !== 'number' || target <= 0) {
      setValue(target || 0);
      return;
    }
    let raf;
    let startedAt = null;
    const start = (t) => {
      startedAt = t;
      tick(t);
    };
    const tick = (t) => {
      const elapsed = t - startedAt;
      const progress = Math.min(1, elapsed / duration);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    const delayId = setTimeout(() => { raf = requestAnimationFrame(start); }, delay);
    return () => { clearTimeout(delayId); if (raf) cancelAnimationFrame(raf); };
  }, [target, duration, delay]);
  return value;
}

export default function LevelCompleteCelebration({
  stars = 3,
  levelScore = 0,
  carsDestroyed = 0,
  bikesHit = 0,
  reward = 0,
  weeklyScore = 0,
  t,
}) {
  const animatedPoints = useCountUp(levelScore, 1200, 700);
  const animatedCars = useCountUp(carsDestroyed, 900, 400);
  const animatedCoins = useCountUp(reward, 900, 1000);
  const animatedWeekly = useCountUp(weeklyScore, 1100, 1100);

  return (
    <div className="space-y-5 relative overflow-hidden">
      {/* Trophy header with animated rays */}
      <div className="relative flex justify-center pt-1 pb-1">
        {/* Gold ray burst behind trophy */}
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(255,196,80,0.35) 0%, rgba(255,196,80,0.08) 40%, rgba(255,196,80,0) 70%)',
            animation: 'cdCelebrateGlow 2.4s ease-in-out infinite',
          }}
        />
        <div
          className="relative flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 30% 25%, rgba(255,247,180,0.55) 0%, rgba(245,200,90,0.55) 40%, rgba(150,110,30,0.55) 100%)',
            boxShadow:
              '0 0 0 1px rgba(255,237,180,0.55), 0 8px 30px -8px rgba(180,130,40,0.7), 0 0 36px rgba(255,196,80,0.28)',
            backdropFilter: 'blur(14px)',
            animation: 'cdCelebrateTrophy 1200ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <Trophy className="w-9 h-9 sm:w-11 sm:h-11 text-amber-100" strokeWidth={1.8} />
        </div>
      </div>

      <style>{`
        @keyframes cdCelebrateGlow {
          0%, 100% { opacity: 0.55; transform: translate(-50%, -50%) scale(0.95); }
          50%      { opacity: 1;     transform: translate(-50%, -50%) scale(1.08); }
        }
        @keyframes cdCelebrateTrophy {
          0%   { transform: scale(0.35) translateY(-30px); opacity: 0; }
          60%  { transform: scale(1.18); opacity: 1; }
          80%  { transform: scale(0.96); }
          100% { transform: scale(1); }
        }
        @keyframes cdStarPop {
          0%   { transform: scale(0) rotate(-25deg); opacity: 0; }
          55%  { transform: scale(1.35) rotate(8deg); opacity: 1; }
          75%  { transform: scale(0.92) rotate(-3deg); }
          100% { transform: scale(1) rotate(0); }
        }
        @keyframes cdHeroPulse {
          0%, 100% { transform: scale(1); }
          50%      { transform: scale(1.02); }
        }
      `}</style>

      {/* 3-star reveal */}
      <div className="flex items-center justify-center gap-3 sm:gap-4 py-1">
        {[0, 1, 2].map(i => {
          const earned = i < stars;
          return (
            <div
              key={i}
              style={{
                animation: earned
                  ? `cdStarPop 720ms cubic-bezier(0.22, 1, 0.36, 1) ${260 + i * 220}ms both`
                  : 'none',
                filter: earned
                  ? 'drop-shadow(0 0 14px rgba(251, 191, 36, 0.85)) drop-shadow(0 4px 8px rgba(0,0,0,0.55))'
                  : 'grayscale(100%)',
                opacity: earned ? 1 : 0.28,
              }}
            >
              <Star
                className={`w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 ${earned ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'}`}
                strokeWidth={1.5}
              />
            </div>
          );
        })}
      </div>

      {/* Hero stat — big count-up Points Earned */}
      <div
        className="relative px-6 py-5 rounded-[24px] text-center overflow-hidden"
        style={{
          background:
            'linear-gradient(135deg, rgba(255,196,80,0.10) 0%, rgba(28,79,138,0.18) 50%, rgba(15,23,42,0.6) 100%)',
          backdropFilter: 'blur(14px) saturate(160%)',
          border: '1px solid rgba(255,237,180,0.25)',
          boxShadow: '0 12px 36px -10px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.08)',
        }}
      >
        <div
          className="absolute -top-12 left-1/2 -translate-x-1/2 w-2/3 h-20 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse, rgba(255,200,80,0.22) 0%, transparent 70%)',
          }}
        />
        <p className="text-xs uppercase tracking-wider text-amber-200/70 mb-1">
          {t ? t('stats.pointsEarned') : 'Points Earned'}
        </p>
        <div
          className="relative flex items-center justify-center gap-2"
          style={{ animation: 'cdHeroPulse 2.6s ease-in-out infinite' }}
        >
          <span
            className="text-5xl sm:text-6xl font-black tabular-nums"
            style={{
              fontFamily: "'Bungee', system-ui, sans-serif",
              background: 'linear-gradient(180deg, #fff7c2 0%, #ffd86b 45%, #b8923f 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: '0 4px 20px rgba(255,196,80,0.45)',
              letterSpacing: '0.02em',
            }}
          >
            {animatedPoints.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Secondary stat tiles — luxury glass */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {/* Cars */}
        <div
          className="px-2 py-3 rounded-2xl text-center"
          style={{
            background:
              'linear-gradient(135deg, rgba(74,222,128,0.10), rgba(15,23,42,0.55))',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(74,222,128,0.30)',
          }}
        >
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <Target className="w-5 h-5 text-emerald-300" strokeWidth={2} />
            <span className="text-xl font-bold text-emerald-300 tabular-nums">{animatedCars}</span>
          </div>
          <p className="text-[10px] sm:text-xs text-gray-300 uppercase tracking-wide">
            {t ? t('stats.carsDestroyed') : 'Cars'}
          </p>
        </div>

        {/* Bikes */}
        <div
          className="px-2 py-3 rounded-2xl text-center"
          style={{
            background:
              bikesHit === 0
                ? 'linear-gradient(135deg, rgba(96,165,250,0.10), rgba(15,23,42,0.55))'
                : 'linear-gradient(135deg, rgba(248,113,113,0.12), rgba(15,23,42,0.55))',
            backdropFilter: 'blur(10px)',
            border: bikesHit === 0
              ? '1px solid rgba(96,165,250,0.30)'
              : '1px solid rgba(248,113,113,0.35)',
          }}
        >
          <div className="flex items-center justify-center gap-1.5 mb-1">
            {bikesHit === 0 ? (
              <Sparkles className="w-5 h-5 text-sky-300" strokeWidth={2} />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-300" strokeWidth={2} />
            )}
            <span className={`text-xl font-bold tabular-nums ${bikesHit === 0 ? 'text-sky-300' : 'text-red-300'}`}>
              {bikesHit}
            </span>
          </div>
          <p className="text-[10px] sm:text-xs text-gray-300 uppercase tracking-wide">
            {t ? t('stats.bikesHit') : 'Bikes hit'}
          </p>
        </div>

        {/* Coins */}
        <div
          className="px-2 py-3 rounded-2xl text-center"
          style={{
            background:
              'linear-gradient(135deg, rgba(245,158,11,0.14), rgba(15,23,42,0.55))',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(245,158,11,0.35)',
          }}
        >
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <Coins className="w-5 h-5 text-amber-300" strokeWidth={2} />
            <span className="text-xl font-bold text-amber-300 tabular-nums">+{animatedCoins}</span>
          </div>
          <p className="text-[10px] sm:text-xs text-gray-300 uppercase tracking-wide">
            {t ? t('stats.coinsEarned') : 'Coins'}
          </p>
        </div>
      </div>

      {/* Weekly subtotal */}
      <div className="border-t border-white/8 pt-3 text-center">
        <p className="text-gray-300 text-sm">
          {t ? t('stats.weeklyScore') : 'Weekly'}{' · '}
          <span
            className="text-xl font-bold tabular-nums"
            style={{
              background: 'linear-gradient(180deg, #cfe8ff 0%, #5fa8f0 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {animatedWeekly.toLocaleString()}
          </span>
        </p>
      </div>
    </div>
  );
}
