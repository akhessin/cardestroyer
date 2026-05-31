/* EndOfLevelOverlay.jsx — Car Destroyer
   Unified end-of-level sequence: a two-beat splash → glass results dialog,
   themed for win / fail (time's up) / gameover (out of lives).
   Replaces both the flat green/red `gameResult` text overlay in GameCanvas
   AND the plain `showModal` level-complete / level-failed / game-over dialogs.

   Usage (mount once, above the canvas, when a level ends):
     <EndOfLevelOverlay
        outcome="win"            // 'win' | 'fail' | 'gameover'
        level={3} zone="City Lights"
        stars={2}                // win
        score={3420} coins={240} isBest
        destroyed={9} target={11} livesLeft={4}   // fail
        weekScore={12480} livesResetIn={{hours:2, minutes:14}}  // gameover
        onNext={...} onRetry={...} onMenu={...} onLeaderboard={...}
        t={t}
     />
   Pass only the props relevant to the outcome. Buttons you don't pass are hidden. */

import React, { useEffect, useRef, useState } from 'react';
import { Star, Heart, Crown, RotateCcw, Play, Home, Target, Coins, Trophy, Car, Bike, Sparkles } from 'lucide-react';
import { Button3D } from './UIComponents';

// one-time keyframes (cd- prefixed, won't collide with index.css)
function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById('cd-eol-styles')) return;
  const s = document.createElement('style');
  s.id = 'cd-eol-styles';
  s.textContent = `
  @keyframes cdSplashIn{0%{transform:scale(.55);opacity:0}60%{transform:scale(1.07);opacity:1}100%{transform:scale(1);opacity:1}}
  @keyframes cdSplashOut{to{transform:scale(1.18) translateY(-12px);opacity:0}}
  @keyframes cdRing{0%{transform:scale(.2);opacity:0}18%{opacity:.75}100%{transform:scale(3);opacity:0}}
  @keyframes cdSpin{to{transform:rotate(360deg)}}
  @keyframes cdDialogIn{0%{transform:translateY(40px) scale(.92);opacity:0}60%{transform:translateY(-4px) scale(1.01)}100%{transform:translateY(0) scale(1);opacity:1}}
  @keyframes cdStarPop{0%{transform:scale(0) rotate(-20deg);opacity:0}70%{transform:scale(1.18) rotate(4deg);opacity:1}100%{transform:scale(1) rotate(0);opacity:1}}
  @keyframes cdBar{from{width:0}}
  @keyframes cdHeroIn{0%{transform:scale(.55);opacity:0}65%{transform:scale(1.14);opacity:1}100%{transform:scale(1);opacity:1}}
  @keyframes cdStatIn{0%{transform:translateY(13px) scale(.8);opacity:0}68%{transform:translateY(-3px) scale(1.06)}100%{transform:translateY(0) scale(1);opacity:1}}
  @keyframes cdLineIn{0%{transform:translateY(6px);opacity:0}100%{transform:translateY(0);opacity:1}}
  .cd-splash{animation:cdSplashIn .52s cubic-bezier(.2,.9,.25,1.25) forwards}
  .cd-splash.out{animation:cdSplashOut .42s ease-in forwards}
  .cd-dialog{animation:cdDialogIn .54s cubic-bezier(.2,.9,.25,1.16) forwards}
  .cd-star{transform:scale(0);opacity:0}
  .cd-star.pop{animation:cdStarPop .46s cubic-bezier(.2,.9,.25,1.5) forwards}
  .cd-hero{display:inline-block;opacity:0;animation:cdHeroIn .5s cubic-bezier(.2,.9,.25,1.5) forwards}
  .cd-stat{opacity:0;animation:cdStatIn .44s cubic-bezier(.2,.9,.25,1.5) forwards}
  .cd-line{opacity:0;animation:cdLineIn .4s ease-out forwards}
  @media (prefers-reduced-motion: reduce){.cd-splash,.cd-splash.out,.cd-dialog,.cd-star.pop,.cd-hero,.cd-stat,.cd-line{animation-duration:.001ms!important}}
  `;
  document.head.appendChild(s);
}

const THEME = {
  win:      { title: ['LEVEL', 'CLEAR!'], grad: 'linear-gradient(180deg,#fff6c2 0%,#ffd86b 30%,#f0b234 60%,#c98a16 100%)', ray: 'rgba(255,216,107,', ring: 'rgba(255,224,150,.7)', sub: '#ffe6a6', glow: 'rgba(255,195,0,.22)', confetti: true },
  fail:     { title: ["TIME'S", 'UP!'],   grad: 'linear-gradient(180deg,#ffe0b0 0%,#ff9a3c 38%,#e2632a 70%,#b23d18 100%)', ray: 'rgba(255,154,60,', ring: 'rgba(255,160,80,.65)', sub: '#ffcaa0', glow: 'rgba(255,140,40,.2)', confetti: false },
  gameover: { title: ['GAME', 'OVER'],    grad: 'linear-gradient(180deg,#ffd0d8 0%,#ff5d7a 40%,#a3193a 75%,#601420 100%)', ray: 'rgba(255,93,122,', ring: 'rgba(255,120,140,.6)', sub: '#ffb6c2', glow: 'rgba(255,60,90,.18)', confetti: false },
};
const CONFETTI = ['#ffd86b', '#fff6c2', '#ffffff', '#c9a96a', '#7fb0ee'];

function useCountUp(target, ms, active) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf; const start = performance.now();
    const tick = (now) => { const t = Math.min((now - start) / ms, 1); setV(Math.floor((1 - Math.pow(1 - t, 3)) * target)); if (t < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, active]);
  return v;
}

export function EndOfLevelOverlay({
  outcome = 'win', level, zone, stars = 2, coins = 0,
  destroyed = 0, target = 0, livesLeft = 0, weekScore = 0, livesResetIn,
  bikesHit = 0, levelScore = 0, prevBest = 0, isNewBest = false,
  onNext, onRetry, onMenu, onLeaderboard, t,
}) {
  injectStyles();
  const th = THEME[outcome] || THEME.win;
  const [phase, setPhase] = useState('splash'); // 'splash' | 'out' | 'dialog'
  const confettiRef = useRef(null);
  const tr = (k, d) => (t ? t(k) : d);

  // i18n: the big beat-1 splash title was hardcoded English (LEVEL CLEAR! / TIME'S
  // UP! / GAME OVER). Translate it; fall back to the THEME English. Split into ~2
  // balanced lines on word boundaries for the stacked look (CJK has no spaces, so
  // it renders as a single line).
  const splashKey = outcome === 'fail' ? 'game.splashFail' : outcome === 'gameover' ? 'game.gameOver' : 'game.splashWin';
  const splashWords = tr(splashKey, th.title.join(' ')).trim().split(/\s+/);
  const splashMid = Math.ceil(splashWords.length / 2);
  const splashL1 = splashWords.slice(0, splashMid).join(' ');
  const splashL2 = splashWords.slice(splashMid).join(' ');

  // win: reactive headline keyed to the star rating, plus the single most useful
  // "how do I earn the next star" nudge (avoid bikes first, otherwise score more).
  const winTitle = stars >= 3 ? tr('game.winPerfect', 'PERFECT!') : stars === 2 ? tr('game.winGreat', 'GREAT!') : tr('game.winOk', 'CLEARED!');
  const hintText = bikesHit > 0 ? tr('game.hintBikes', 'Hit no bikes') : tr('game.hintScore', 'Score more points');

  // timeline
  useEffect(() => {
    const a = setTimeout(() => setPhase('out'), 1500);
    const b = setTimeout(() => setPhase('dialog'), 1900);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  // confetti (win)
  useEffect(() => {
    if (!th.confetti) return;
    const host = confettiRef.current; if (!host) return;
    const W = host.clientWidth, H = host.clientHeight, cx = W / 2, cy = H * 0.42;
    const pieces = [];
    for (let i = 0; i < 44; i++) {
      const p = document.createElement('i');
      const w = 5 + Math.random() * 6;
      Object.assign(p.style, { position: 'absolute', left: cx + 'px', top: cy + 'px', width: w + 'px', height: w * 1.5 + 'px', borderRadius: '2px', background: CONFETTI[(Math.random() * CONFETTI.length) | 0], opacity: '1', transform: 'translate(0,0)' });
      host.appendChild(p); pieces.push(p);
      const ang = Math.random() * Math.PI * 2, dist = 60 + Math.random() * Math.min(W, 380);
      const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist * 0.7 + 140 + Math.random() * 160, rot = Math.random() * 720 - 360, dur = 1200 + Math.random() * 1000;
      requestAnimationFrame(() => { p.style.transition = `transform ${dur}ms cubic-bezier(.18,.7,.3,1),opacity ${dur}ms ease-in`; p.style.transform = `translate(${dx}px,${dy}px) rotate(${rot}deg)`; p.style.opacity = '0'; });
    }
    return () => pieces.forEach(p => p.remove());
  }, [th.confetti]);

  const showDialog = phase === 'dialog';
  const cn = useCountUp(coins, 850, showDialog && outcome === 'win');
  const pn = useCountUp(levelScore, 950, showDialog && outcome === 'win');   // hero points
  const dn = useCountUp(destroyed, 850, showDialog && (outcome === 'win' || outcome === 'fail'));

  const sunburst = `conic-gradient(from 0deg,${th.ray}0) 0deg,${th.ray}.16) 12deg,${th.ray}0) 24deg,${th.ray}0) 36deg,${th.ray}.16) 48deg,${th.ray}0) 60deg)`;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center overflow-hidden" style={{ background: `radial-gradient(ellipse at center, rgba(4,6,12,${showDialog ? 0.78 : 0.42}), rgba(4,6,12,${showDialog ? 0.9 : 0.6}))`, transition: 'background .5s ease' }}>
      {/* confetti layer */}
      <div ref={confettiRef} className="absolute inset-0 pointer-events-none" />

      {/* BEAT 1 — splash */}
      {phase !== 'dialog' && (
        <div className={`cd-splash ${phase === 'out' ? 'out' : ''} absolute inset-0 flex flex-col items-center justify-center pointer-events-none`}>
          <div className="absolute rounded-full" style={{ width: 520, height: 520, background: sunburst, WebkitMask: 'radial-gradient(circle,#000 12%,transparent 62%)', mask: 'radial-gradient(circle,#000 12%,transparent 62%)', animation: 'cdSpin 10s linear infinite' }} />
          <div className="absolute rounded-full" style={{ width: 300, height: 300, background: `radial-gradient(circle,${th.glow} 0%,transparent 65%)` }} />
          <div className="absolute rounded-full" style={{ width: 160, height: 160, border: `3px solid ${th.ring}`, animation: 'cdRing .9s ease-out forwards' }} />
          <div className="relative text-center leading-[.9]" style={{ fontFamily: "'Bungee',sans-serif", fontSize: 46, background: th.grad, WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 3px 0 rgba(40,20,4,.5)) drop-shadow(0 6px 14px rgba(0,0,0,.6))' }}>
            {splashL1}{splashL2 ? <><br />{splashL2}</> : null}
          </div>
          {(zone || level) && <div className="relative mt-3" style={{ fontFamily: "'Fredoka',sans-serif", fontWeight: 600, fontSize: 13, letterSpacing: '2.5px', textTransform: 'uppercase', color: th.sub, textShadow: '0 2px 6px rgba(0,0,0,.6)' }}>{zone ? `${zone} · ` : ''}{tr('game.levelLabel', 'Level')} {level}</div>}
        </div>
      )}

      {/* BEAT 2 — results dialog */}
      {showDialog && (
        <div className="cd-dialog relative w-[296px] max-w-[90vw] rounded-[28px] px-5 pt-6 pb-5 text-center overflow-hidden"
          style={{ background: 'linear-gradient(135deg,rgba(34,32,40,.97),rgba(20,18,30,.98))', border: '1px solid rgba(255,255,255,.12)', boxShadow: `0 30px 70px -18px rgba(0,0,0,.75),0 10px 30px -12px ${th.glow},inset 0 1px 0 rgba(255,255,255,.09)` }}>
          <div className="absolute left-1/2 -translate-x-1/2 pointer-events-none" style={{ top: -34, width: '70%', height: 64, background: `radial-gradient(ellipse,${th.glow},transparent 70%)` }} />

          {outcome === 'win' && (<>
            <div className="flex justify-center gap-2 mb-1 h-[52px] items-center">
              {[0, 1, 2].map(i => (
                <span key={i} className="cd-star pop" style={{ animationDelay: `${i * 160}ms` }}>
                  <Star size={i === 1 ? 42 : 34} style={{ marginTop: i === 1 ? -6 : 0 }} fill={i < stars ? (i === 1 ? '#ffe27a' : '#ffd86b') : 'none'} stroke={i < stars ? '#8a6a2a' : 'rgba(255,255,255,.32)'} strokeWidth={i < stars ? 1 : 1.6} />
                </span>
              ))}
            </div>
            <div style={{ fontFamily: "'Bungee',sans-serif", fontSize: 22, color: '#fff' }}>{winTitle}</div>

            {/* 3★ → celebrate; otherwise one concrete nudge toward the next star */}
            {stars >= 3 ? (
              <div className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-full" style={{ background: 'linear-gradient(180deg,rgba(255,216,107,.22),rgba(255,216,107,.08))', border: '1px solid rgba(255,216,107,.4)' }}>
                <Sparkles size={12} style={{ color: '#ffe6a6' }} />
                <span style={{ fontSize: 11, fontWeight: 600, color: '#ffe6a6' }}>{tr('game.perfectRun', 'Perfect run!')}</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-1.5 mt-2" style={{ fontSize: 11, color: '#aeb6c6' }}>
                <span>{hintText}</span>
                <span className="inline-flex items-center" style={{ gap: 1 }}>{[0, 1, 2].map(i => <Star key={i} size={11} fill="#ffd86b" stroke="none" />)}</span>
              </div>
            )}

            {/* hero — points earned this level (count-up + scale-pop) */}
            <div className="mt-3.5">
              <div className="cd-hero" style={{ animationDelay: '200ms', fontFamily: "'Fredoka',sans-serif", fontWeight: 700, fontSize: 38, color: '#fff', lineHeight: 1 }}>{pn.toLocaleString()}</div>
              <div style={{ fontSize: 10, letterSpacing: '1.2px', textTransform: 'uppercase', color: '#aeb6c6', marginTop: 3 }}>{tr('game.statPoints', 'Points')}</div>
            </div>

            {/* secondary stats: cars / bikes / coins — cascade in left→right */}
            <div className="flex gap-2 justify-center mt-3.5 mb-1">
              <Chip icon={<Car size={13} />} v={`${dn}/${target}`} l={tr('game.statCars', 'Cars')} delay={360} />
              <Chip icon={<Bike size={13} />} v={bikesHit} l={tr('game.statBikes', 'Bikes')} clean={bikesHit === 0} delay={470} />
              <Chip icon={<Coins size={13} />} v={'+' + cn.toLocaleString()} l={tr('shop.coins', 'Coins')} gold delay={580} />
            </div>

            {/* record line: new best pill, else the standing record to chase */}
            <div className="cd-line mt-2.5 h-5 flex items-center justify-center" style={{ animationDelay: '700ms' }}>
              {isNewBest ? <RecordPill t={tr} /> : prevBest > 0 ? (
                <span style={{ fontSize: 11, color: '#8b93a6' }}>{tr('game.recordLabel', 'Record')}: <b style={{ color: '#c9a96a' }}>{prevBest.toLocaleString()}</b></span>
              ) : null}
            </div>

            {weekScore > 0 && <div className="cd-line mt-0.5" style={{ animationDelay: '790ms', fontSize: 10.5, color: '#7f8698' }}>{tr('menu.weekScore', 'Week Score')}: <b style={{ color: '#aeb6c6' }}>{weekScore.toLocaleString()}</b></div>}
          </>)}

          {outcome === 'fail' && (<>
            <div style={{ fontFamily: "'Fredoka',sans-serif", fontWeight: 600, fontSize: 11, letterSpacing: '3px', textTransform: 'uppercase', color: th.sub, marginBottom: 8 }}>{tr('game.soClose', 'So close')}</div>
            <div style={{ fontFamily: "'Bungee',sans-serif", fontSize: 22, color: '#fff' }}>{tr('game.almost', 'Almost had it!')}</div>
            <div className="mt-4" style={{ fontFamily: "'Fredoka',sans-serif", fontWeight: 700, fontSize: 30, color: '#fff' }}><span style={{ color: '#ff9a3c' }}>{dn}</span>/{target}</div>
            <div style={{ fontSize: 10, letterSpacing: '.8px', textTransform: 'uppercase', color: '#aeb6c6', marginTop: 4 }}>{tr('game.carsDestroyed', 'Cars destroyed')}</div>
            <div className="h-3.5 rounded-full my-3 overflow-hidden" style={{ border: '2px solid rgba(0,0,0,.4)', background: 'rgba(0,0,0,.4)' }}>
              <div style={{ width: `${Math.min(100, (destroyed / Math.max(1, target)) * 100)}%`, height: '100%', borderRadius: 999, background: 'linear-gradient(180deg,#ffc07a,#ff9a3c 60%,#e2632a)', animation: 'cdBar .9s cubic-bezier(.2,.7,.3,1)' }} />
            </div>
            <div className="flex items-center justify-center gap-2 mb-1" style={{ fontSize: 12, color: '#aeb6c6', whiteSpace: 'nowrap' }}>
              <span>{tr('game.livesLeft', 'Lives left')}</span>
              <span className="flex gap-0.5">{[0, 1, 2, 3, 4].map(i => <Star key={i} size={13} fill={i < livesLeft ? '#ff4d5e' : 'none'} stroke={i < livesLeft ? '#b81d28' : 'rgba(255,255,255,.3)'} strokeWidth={1.6} style={{ display: 'none' }} />)}</span>
              <span className="flex gap-0.5">{[0, 1, 2, 3, 4].map(i => <Heart key={i} size={14} fill={i < livesLeft ? '#ff4d5e' : 'none'} stroke={i < livesLeft ? '#b81d28' : 'rgba(255,255,255,.3)'} strokeWidth={1.6} />)}</span>
            </div>
          </>)}

          {outcome === 'gameover' && (<>
            <div className="flex justify-center gap-1.5 mb-3">{[0, 1, 2, 3, 4].map(i => <Heart key={i} size={20} fill="none" stroke="rgba(255,255,255,.28)" strokeWidth={1.8} />)}</div>
            <div style={{ fontFamily: "'Bungee',sans-serif", fontSize: 21, color: '#fff' }}>{tr('game.gameOver', 'Out of Lives')}</div>
            {livesResetIn && (<>
              <div className="mt-4" style={{ fontSize: 10, letterSpacing: '.8px', textTransform: 'uppercase', color: '#aeb6c6' }}>{tr('game.newLivesIn', 'New lives in')}</div>
              <div style={{ fontFamily: "'Fredoka',sans-serif", fontWeight: 700, fontSize: 26, color: '#ffd86b' }}>{livesResetIn.hours}h {livesResetIn.minutes}m</div>
            </>)}
            <div className="mt-3 text-xs" style={{ color: '#aeb6c6' }}>{tr('menu.weekScore', 'Week score')}: <b className="text-white">{weekScore.toLocaleString()}</b></div>
          </>)}

          {/* actions */}
          <div className="flex flex-col gap-2.5 mt-4">
            {outcome === 'win' && onNext && <Button3D onClick={onNext} variant="success" size="lg" fullWidth icon={<Play />}>{tr('game.nextLevel', 'Next Level')}</Button3D>}
            {outcome === 'fail' && onRetry && <Button3D onClick={onRetry} variant="accent" size="lg" fullWidth icon={<RotateCcw />}>{tr('game.retry', 'Retry Level')}</Button3D>}
            {outcome === 'gameover' && onLeaderboard && <Button3D onClick={onLeaderboard} variant="accent" size="lg" fullWidth icon={<Trophy />}>{tr('menu.leaderboardButton', 'Leaderboard')}</Button3D>}
            {outcome === 'fail' && onMenu && <Button3D onClick={onMenu} variant="gray" fullWidth icon={<Target />}>{tr('levelSelect.title', 'Choose Level')}</Button3D>}
            {onMenu && outcome !== 'fail' && <Button3D onClick={onMenu} variant="gray" fullWidth icon={<Home />}>{tr('game.backToMenu', 'Menu')}</Button3D>}
          </div>
        </div>
      )}
    </div>
  );
}

function Chip({ v, l, gold, clean, icon, delay = 0 }) {
  const color = gold ? '#ffd86b' : clean ? '#74e39b' : '#fff';
  return (
    <div className="cd-stat flex-1 rounded-[15px] py-2 px-1" style={{ animationDelay: `${delay}ms`, background: 'linear-gradient(180deg,rgba(12,16,28,.6),rgba(8,11,20,.72))', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.1),inset 0 -3px 6px rgba(0,0,0,.5)' }}>
      <div className="flex items-center justify-center" style={{ fontFamily: "'Fredoka',sans-serif", fontWeight: 700, fontSize: 17, color, lineHeight: 1, gap: 3 }}>
        {icon ? <span style={{ opacity: .8, display: 'inline-flex' }}>{icon}</span> : null}
        <span>{v}</span>
      </div>
      <div style={{ fontSize: 9, letterSpacing: '.7px', textTransform: 'uppercase', color: '#aeb6c6', marginTop: 5 }}>{l}</div>
    </div>
  );
}
function RecordPill({ t }) {
  return (
    <div className="inline-flex items-center gap-1.5 mb-3.5 px-2.5 py-1 rounded-full" style={{ background: 'linear-gradient(180deg,rgba(201,169,106,.22),rgba(201,169,106,.1))', border: '1px solid rgba(201,169,106,.4)', whiteSpace: 'nowrap' }}>
      <Star size={12} fill="#ffe6a6" stroke="none" />
      <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.4px', color: '#ffe6a6' }}>{t('game.newBest', 'New personal best')}</span>
    </div>
  );
}

export default EndOfLevelOverlay;
