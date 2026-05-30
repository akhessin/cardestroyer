/* PremiumUI.jsx — Car Destroyer
   Drop-in glass components for the surfaces that hadn't been designed yet.
   All built on the existing Button3D + lucide-react + Tailwind v4 system.
   Each is self-contained; import what you need.

   import { GlassModal, GlassToast, BrandedLoader, SkeletonCard, EmptyState,
            ConfirmDialog, NoLivesModal, SettingsPanel, DailyReward,
            AccountSyncModal, NameChangeModal, InstallSheet, ShopFilterBar,
            BuyConfirm, LevelTile } from './PremiumUI';
*/
import React, { useEffect, useState } from 'react';
import {
  Volume2, Music, Activity, Globe, UserCircle, Check, ShoppingCart, Cloud,
  Coins, Trophy, Lock, Star, AlertTriangle, Share, X, Info, Heart, ArrowRight, RotateCcw, Play,
} from 'lucide-react';
import { Button3D } from './UIComponents';

const CHAMP = '#d8b878';

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById('cd-premium-styles')) return;
  const s = document.createElement('style'); s.id = 'cd-premium-styles';
  s.textContent = `
  @keyframes cdShim{0%{background-position:200% 0}100%{background-position:-200% 0}}
  @keyframes cdSpinP{to{transform:rotate(360deg)}}
  @keyframes cdSheetUp{0%{transform:translateY(100%);opacity:0}100%{transform:translateY(0);opacity:1}}
  @keyframes cdModalIn{0%{transform:scale(.92) translateY(16px);opacity:0}100%{transform:scale(1) translateY(0);opacity:1}}
  .cd-sk{background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.13),rgba(255,255,255,.05));background-size:200% 100%;animation:cdShim 1.4s linear infinite}
  .cd-modal-in{animation:cdModalIn .32s cubic-bezier(.22,1,.36,1)}
  .cd-sheet-in{animation:cdSheetUp .34s cubic-bezier(.22,1,.36,1)}
  @media (prefers-reduced-motion: reduce){.cd-modal-in,.cd-sheet-in,.cd-sk{animation-duration:.001ms!important}}`;
  document.head.appendChild(s);
}

/* ---------- base glass modal ---------- */
export function GlassModal({ open = true, onClose, title, children, maxW = 'max-w-sm', sheet = false }) {
  injectStyles();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[200] flex p-4" style={{ alignItems: sheet ? 'flex-end' : 'center', justifyContent: 'center', background: 'radial-gradient(ellipse at center,rgba(0,0,0,.7),rgba(0,0,0,.9))', backdropFilter: 'blur(6px)' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className={`${sheet ? 'cd-sheet-in w-full' : 'cd-modal-in w-full'} ${maxW} relative overflow-hidden`}
        style={{ borderRadius: sheet ? '24px 24px 16px 16px' : 28, background: 'linear-gradient(135deg,rgba(34,34,52,.97),rgba(20,18,32,.98))', border: '1px solid rgba(255,255,255,.12)', boxShadow: '0 30px 70px -18px rgba(0,0,0,.75),inset 0 1px 0 rgba(255,255,255,.08)' }}>
        <div className="absolute left-1/2 -translate-x-1/2 pointer-events-none" style={{ top: -30, width: '66%', height: 60, background: 'radial-gradient(ellipse,rgba(255,195,0,.16),transparent 70%)' }} />
        {sheet && <div className="mx-auto mt-3 mb-1 rounded-full" style={{ width: 38, height: 4, background: 'rgba(255,255,255,.2)' }} />}
        {title && <h2 className="relative font-bungee text-xl text-white text-center px-6 pt-5">{title}</h2>}
        <div className="relative px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

/* ---------- toasts (glass + lucide) ---------- */
const TOAST_CFG = {
  success: { Icon: Check, c: '#7ee6a0', bg: 'rgba(74,222,128,.18)' },
  info: { Icon: Info, c: '#9ab8f5', bg: 'rgba(91,141,239,.18)' },
  warning: { Icon: AlertTriangle, c: '#e6c477', bg: 'rgba(201,169,106,.2)' },
};
export function GlassToast({ type = 'info', title, subtitle, onClose, duration = 3000 }) {
  injectStyles();
  const { Icon, c, bg } = TOAST_CFG[type] || TOAST_CFG.info;
  useEffect(() => { if (!duration) return; const t = setTimeout(() => onClose && onClose(), duration); return () => clearTimeout(t); }, [duration, onClose]);
  return (
    <div className="flex items-start gap-3 rounded-2xl px-4 py-3 max-w-sm" style={{ background: 'linear-gradient(135deg,rgba(32,36,50,.92),rgba(18,20,30,.95))', border: '1px solid rgba(255,255,255,.18)', boxShadow: '0 12px 26px -12px rgba(0,0,0,.6)', backdropFilter: 'blur(10px)' }}>
      <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: bg, color: c }}><Icon size={17} /></span>
      {/* full-sentence messages are passed as `title`, so wrap (no truncate) and keep it readable */}
      <div className="min-w-0"><div className="text-sm font-fredoka font-semibold text-white leading-snug break-words">{title}</div>{subtitle && <div className="text-[11.5px] text-gray-400 leading-snug break-words mt-0.5">{subtitle}</div>}</div>
    </div>
  );
}

/* ---------- loading & skeleton ---------- */
export function BrandedLoader({ label = 'LOADING' }) {
  injectStyles();
  return (
    <div className="flex flex-col items-center gap-3">
      <div style={{ width: 54, height: 54, borderRadius: '50%', border: '4px solid rgba(255,255,255,.1)', borderTopColor: CHAMP, animation: 'cdSpinP 1s linear infinite' }} />
      <div style={{ fontFamily: "'Bungee',sans-serif", fontSize: 11, background: 'linear-gradient(180deg,#fff,#c8c8c8)', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{label}</div>
    </div>
  );
}
export function SkeletonCard() {
  injectStyles();
  return (
    <div className="rounded-2xl p-3 w-full" style={{ background: 'linear-gradient(180deg,rgba(40,46,62,.5),rgba(18,22,32,.6))', border: '1px solid rgba(255,255,255,.08)' }}>
      <div className="cd-sk rounded-lg" style={{ height: 54, marginBottom: 10 }} />
      <div className="cd-sk rounded" style={{ height: 12, width: '70%', marginBottom: 7 }} />
      <div className="cd-sk rounded" style={{ height: 12, width: '45%', marginBottom: 12 }} />
      <div className="cd-sk rounded-xl" style={{ height: 30 }} />
    </div>
  );
}

/* ---------- empty state ---------- */
export function EmptyState({ icon, title, body, cta, onCta, variant = 'primary' }) {
  return (
    <div className="text-center rounded-[18px] px-5 py-6 max-w-xs mx-auto" style={{ background: 'linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.02))', border: '1px solid rgba(255,255,255,.1)' }}>
      {icon && <div className="flex justify-center mb-2" style={{ color: CHAMP }}>{icon}</div>}
      <div className="font-fredoka font-semibold text-white text-base">{title}</div>
      <div className="text-[12.5px] text-gray-300 mt-1.5 mb-3.5 leading-snug">{body}</div>
      {cta && <Button3D onClick={onCta} variant={variant} size="md">{cta}</Button3D>}
    </div>
  );
}

/* ---------- confirm dialog (pause / quit, generic) ---------- */
export function ConfirmDialog({ open = true, onClose, icon, title, body, confirmLabel, cancelLabel = 'Cancel', confirmVariant = 'danger', onConfirm }) {
  return (
    <GlassModal open={open} onClose={onClose} maxW="max-w-[300px]">
      <div className="text-center">
        {icon && <div className="flex justify-center mb-1" style={{ color: '#ff8aa0' }}>{icon}</div>}
        <div className="font-bungee text-lg text-white">{title}</div>
        {body && <p className="text-[13px] text-gray-300 mt-2 leading-snug">{body}</p>}
        <div className="flex flex-col gap-2.5 mt-4">
          <Button3D onClick={onConfirm} variant={confirmVariant} fullWidth>{confirmLabel}</Button3D>
          <Button3D onClick={onClose} variant="gray" fullWidth>{cancelLabel}</Button3D>
        </div>
      </div>
    </GlassModal>
  );
}

/* ---------- no-lives pre-play ---------- */
export function NoLivesModal({ open = true, onClose, livesResetIn, onLeaderboard, t }) {
  const tr = (k, d) => (t ? t(k) : d);
  return (
    <GlassModal open={open} onClose={onClose} maxW="max-w-[300px]">
      <div className="text-center">
        <div className="flex justify-center gap-1.5 mb-3">{[0, 1, 2, 3, 4].map(i => <Heart key={i} size={20} fill="none" stroke="rgba(255,255,255,.28)" strokeWidth={1.8} />)}</div>
        <div className="font-bungee text-lg text-white">{tr('game.noLivesLeft', 'Out of lives')}</div>
        {livesResetIn && (<>
          <div className="mt-3.5 text-[10px] tracking-wider uppercase text-gray-400">{tr('game.newLivesIn', 'Next life in')}</div>
          <div style={{ fontFamily: "'Fredoka',sans-serif", fontWeight: 700, fontSize: 24, color: '#ffd86b' }}>{livesResetIn.hours}h {livesResetIn.minutes}m</div>
        </>)}
        <div className="flex flex-col gap-2.5 mt-4">
          <Button3D onClick={onLeaderboard} variant="accent" fullWidth icon={<Trophy />}>{tr('menu.leaderboardButton', 'See the Leaderboard')}</Button3D>
          <Button3D onClick={onClose} variant="gray" fullWidth>{tr('game.backToMenu', 'Back')}</Button3D>
        </div>
      </div>
    </GlassModal>
  );
}

/* ---------- settings ---------- */
function Toggle({ on, onChange }) {
  return (
    <button onClick={() => onChange && onChange(!on)} className="relative shrink-0 rounded-full transition-colors" style={{ width: 44, height: 25, background: on ? 'linear-gradient(180deg,#4ade80,#1f8a44)' : 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.18)' }}>
      <span className="absolute rounded-full bg-white transition-transform" style={{ top: 2, left: 2, width: 19, height: 19, transform: on ? 'translateX(19px)' : 'none', boxShadow: '0 1px 2px rgba(0,0,0,.4)' }} />
    </button>
  );
}
function SettingRow({ icon, label, children }) {
  return (
    <div className="flex items-center justify-between py-3" style={{ borderBottom: '1px solid rgba(255,255,255,.1)' }}>
      <span className="flex items-center gap-3 text-sm text-white">{icon && <span style={{ color: CHAMP }}>{icon}</span>}{label}</span>
      {children}
    </div>
  );
}
export function SettingsPanel({ open = true, onClose, state = {}, onChange = () => {}, onLanguage, onAccount, language = 'English', synced = true, t }) {
  const tr = (k, d) => (t ? t(k) : d);
  const s = { sound: true, music: false, sfx: 70, ...state };
  return (
    <GlassModal open={open} onClose={onClose} title={tr('settings.title', 'Settings')}>
      <div className="-my-2">
        <SettingRow icon={<Volume2 size={20} />} label={tr('settings.sound', 'Sound')}><Toggle on={s.sound} onChange={v => onChange({ ...s, sound: v })} /></SettingRow>
        <SettingRow icon={<Music size={20} />} label={tr('settings.music', 'Music')}><Toggle on={s.music} onChange={v => onChange({ ...s, music: v })} /></SettingRow>
        <SettingRow icon={<Activity size={20} />} label={tr('settings.sfx', 'SFX volume')}>
          <span className="relative" style={{ width: 120, height: 7, borderRadius: 999, background: 'rgba(255,255,255,.12)' }}>
            <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: s.sfx + '%', background: `linear-gradient(90deg,#c9a96a,#8a6a2a)` }} />
            <span className="absolute rounded-full bg-white" style={{ top: '50%', left: s.sfx + '%', width: 17, height: 17, transform: 'translate(-50%,-50%)', boxShadow: '0 1px 3px rgba(0,0,0,.5)' }} />
          </span>
        </SettingRow>
        <SettingRow icon={<Globe size={20} />} label={tr('settings.language', 'Language')}><button onClick={onLanguage} className="text-xs text-gray-300 rounded-full px-3 py-1.5" style={{ border: '1px solid rgba(255,255,255,.18)' }}>{language} ▾</button></SettingRow>
        <SettingRow icon={<UserCircle size={20} />} label={tr('settings.account', 'Account')}>
          <button onClick={onAccount} className="inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-full" style={{ background: synced ? 'rgba(74,222,128,.16)' : 'rgba(91,141,239,.16)', color: synced ? '#7ee6a0' : '#9ab8f5', border: `1px solid ${synced ? 'rgba(74,222,128,.3)' : 'rgba(91,141,239,.3)'}` }}>{synced ? <><Check size={11} />{tr('settings.synced', 'Synced')}</> : tr('settings.signIn', 'Sign in')}</button>
        </SettingRow>
      </div>
    </GlassModal>
  );
}

/* ---------- daily reward ---------- */
export function DailyReward({ open = true, onClose, days, todayIndex = 3, streak = 3, onClaim, t }) {
  const tr = (k, d, p) => (t ? t(k, p) : d);
  const D = days || [{ amt: 50 }, { amt: 75 }, { amt: 100 }, { amt: 250 }, { amt: 300 }, { amt: 400 }, { amt: 1000 }];
  return (
    <GlassModal open={open} onClose={onClose} title={tr('dailyReward.title', 'Daily Reward')} maxW="max-w-md">
      <div className="flex justify-center mb-4"><span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#ff9a3c' }}><Activity size={15} /> {tr('dailyReward.streak', `${streak}-day streak`, { streak })}</span></div>
      <div className="flex gap-2 flex-wrap justify-center">
        {D.map((d, i) => {
          const claimed = i < todayIndex, today = i === todayIndex;
          return (
            <div key={i} className="rounded-[14px] px-1 py-2.5 text-center relative" style={{ width: 58, background: 'linear-gradient(180deg,rgba(40,46,62,.6),rgba(18,22,32,.7))', border: today ? `1px solid ${CHAMP}` : '1px solid rgba(255,255,255,.1)', boxShadow: today ? `0 0 0 2px rgba(201,169,106,.3)` : 'none', opacity: claimed ? .65 : 1 }}>
              <div className="text-[9px] uppercase tracking-wide" style={{ color: today ? '#ffd86b' : '#7b8499' }}>{today ? tr('dailyReward.today', 'Today') : tr('dailyReward.day', `Day ${i + 1}`, { n: i + 1 })}</div>
              <div className="text-[13px] font-bold mt-1" style={{ color: claimed ? '#7b8499' : '#ffd86b' }}>{d.amt}</div>
              {claimed && <Check size={13} className="mx-auto mt-0.5" color="#7ee6a0" strokeWidth={3} />}
            </div>
          );
        })}
      </div>
      <div className="mt-5"><Button3D onClick={onClaim} variant="accent" size="lg" fullWidth icon={<Coins />}>{tr('dailyReward.claim', `Claim Day ${todayIndex + 1} · +${D[todayIndex].amt}`, { n: todayIndex + 1, amt: D[todayIndex].amt })}</Button3D></div>
    </GlassModal>
  );
}

/* ---------- account & sync ---------- */
export function AccountSyncModal({ open = true, onClose, code, onSave, onRestore, t }) {
  const tr = (k, d) => (t ? t(k) : d);
  return (
    <GlassModal open={open} onClose={onClose} maxW="max-w-[300px]">
      <div className="text-center">
        <Cloud size={34} style={{ color: CHAMP }} className="mx-auto mb-1.5" strokeWidth={1.6} />
        <div className="font-bungee text-base text-white">{tr('auth.saveProgress.title', 'Save your progress')}</div>
        <p className="text-[13px] text-gray-300 mt-2 leading-snug">{tr('auth.saveProgress.subtitle', 'Keep your garage & rank if you switch device.')}</p>
        {code && (<>
          <div className="mt-3 text-[10px] uppercase tracking-wide text-gray-400">{tr('auth.common.yourName', 'Your driver name')}</div>
          <div className="mb-1 mt-1 rounded-[10px] py-2.5 font-mono text-[15px] tracking-[2px]" style={{ color: '#ffe6a6', background: 'rgba(0,0,0,.35)', border: '1px dashed rgba(201,169,106,.45)' }}>{code}</div>
        </>)}
        <div className="flex flex-col gap-2.5 mt-3">
          <Button3D onClick={onSave} variant="primary" fullWidth icon={<Cloud />}>{tr('auth.saveProgress.button', 'Save to Cloud')}</Button3D>
          <Button3D onClick={onRestore} variant="gray" fullWidth>{tr('auth.common.haveAccount', 'I already have an account')}</Button3D>
        </div>
      </div>
    </GlassModal>
  );
}

/* ---------- name change (live availability) ---------- */
export function NameChangeModal({ open = true, onClose, value, onChange, available = true, checking = false, onSave, t }) {
  const tr = (k, d) => (t ? t(k) : d);
  const showState = (value || '').trim().length >= 2;
  return (
    <GlassModal open={open} onClose={onClose} maxW="max-w-[300px]">
      <div className="text-center">
        <div className="font-bungee text-base text-white">{tr('system.changePlayerName', 'Change your name')}</div>
        <input value={value} onChange={e => onChange && onChange(e.target.value)} maxLength={15} placeholder={tr('nameChange.placeholder', 'Driver name…')}
          className="w-full mt-4 h-[42px] rounded-xl px-3 text-sm text-white bg-white/5 outline-none transition"
          style={{ border: `1px solid ${available ? 'rgba(201,169,106,.55)' : 'rgba(255,93,122,.5)'}`, boxShadow: available ? '0 0 0 3px rgba(201,169,106,.15)' : 'none' }} />
        <div className="flex items-center gap-1.5 justify-center text-[11.5px] mt-2" style={{ color: available ? '#7ee6a0' : '#ff8aa0', minHeight: 16 }}>
          {!showState ? null : checking ? tr('nameChange.checking', 'Checking…') : <>{available ? <Check size={13} strokeWidth={2.5} /> : <X size={13} />} {available ? tr('nameChange.available', 'Available') : tr('system.guest.nameTaken', 'Name taken')}</>}
        </div>
        <div className="flex flex-col gap-2.5 mt-4">
          <Button3D onClick={onSave} variant="primary" fullWidth disabled={!available || checking}>{tr('system.confirmChange', 'Save Name')}</Button3D>
          <Button3D onClick={onClose} variant="gray" fullWidth>{tr('buttons.cancel', 'Cancel')}</Button3D>
        </div>
      </div>
    </GlassModal>
  );
}

/* ---------- iOS install sheet ---------- */
export function InstallSheet({ open = true, onClose, t }) {
  // i18n: reuses the existing installPrompt.* keys so the sheet follows the
  // player's language (parity with the old InstallPromptIOS banner). Falls back
  // to English only when no t is supplied.
  const tr = (k, d) => (t ? t(k) : d);
  return (
    <GlassModal open={open} onClose={onClose} sheet maxW="max-w-sm">
      <div className="flex items-center gap-3.5">
        <div className="shrink-0 flex items-center justify-center" style={{ width: 46, height: 46, borderRadius: 12, background: 'radial-gradient(circle at 35% 30%,#1c4f8a,#082a55)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.2)' }}><span style={{ fontFamily: "'Bungee',sans-serif", fontSize: 13, color: '#ffd86b' }}>CD</span></div>
        <div><div className="font-fredoka font-semibold text-sm text-white">{tr('installPrompt.title', 'Add to Home Screen')}</div></div>
      </div>
      <div className="flex items-center gap-2 text-[12.5px] text-gray-300 my-3.5 px-3 py-2.5 rounded-[11px]" style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.1)' }}>{tr('installPrompt.tapBefore', 'Tap')} <Share size={15} color="#5b8def" /> {tr('installPrompt.tapAfter', 'then "Add to Home Screen"')}</div>
      <Button3D onClick={onClose} variant="gray" fullWidth size="sm">{tr('installPrompt.gotIt', 'Maybe later')}</Button3D>
    </GlassModal>
  );
}

/* ---------- shop: affordable filter + buy confirm ---------- */
export function ShopFilterBar({ value = 'affordable', onChange, t }) {
  const tr = (k, d) => (t ? t(k) : d);
  const opts = [['affordable', tr('shop.filterAffordable', 'Affordable')], ['all', tr('shop.filterAll', 'All')], ['owned', tr('shop.filterOwned', 'Owned')]];
  return (
    <div className="flex gap-2 justify-center">
      {opts.map(([k, lbl]) => {
        const on = k === value;
        return <button key={k} onClick={() => onChange && onChange(k)} className="text-xs px-3 py-1.5 rounded-full transition" style={{ border: on ? '1px solid transparent' : '1px solid rgba(255,255,255,.18)', color: on ? '#18181b' : '#aeb6c6', fontWeight: on ? 600 : 400, background: on ? 'linear-gradient(180deg,rgba(253,233,180,.85),rgba(201,169,106,.65))' : 'transparent' }}>{lbl}</button>;
      })}
    </div>
  );
}
export function BuyConfirm({ open = true, onClose, name, cost, balance, onConfirm, t }) {
  const tr = (k, d) => (t ? t(k) : d);
  return (
    <GlassModal open={open} onClose={onClose} maxW="max-w-[260px]">
      <div className="text-center">
        <div className="font-bungee text-[15px] text-white">{tr('shop.buyConfirmTitle', 'Buy')} {name}?</div>
        <div className="flex items-center justify-center gap-1.5 my-3" style={{ fontFamily: "'Fredoka',sans-serif", fontWeight: 700, fontSize: 20, color: '#ffd86b' }}>
          <Coins size={18} />{cost.toLocaleString()}<span className="text-xs text-gray-400 font-medium">→ {(balance - cost).toLocaleString()} {tr('shop.balanceLeft', 'left')}</span>
        </div>
        <div className="flex gap-2.5">
          <Button3D onClick={onConfirm} variant="success" fullWidth icon={<ShoppingCart />}>{tr('shop.buyConfirmAction', 'Confirm')}</Button3D>
          <Button3D onClick={onClose} variant="gray" fullWidth>{tr('buttons.cancel', 'Cancel')}</Button3D>
        </div>
      </div>
    </GlassModal>
  );
}

/* ---------- level-select tile (clear locked/unlocked + legible stars) ---------- */
export function LevelTile({ number, state = 'unlocked', stars = 0, requirement, onClick, t }) {
  const tr = (k, d) => (t ? t(k) : d);
  const base = 'relative flex flex-col items-center justify-center gap-1 rounded-[18px] transition';
  if (state === 'locked') return (
    <div className={base} style={{ width: 80, height: 80, background: 'linear-gradient(180deg,#2a2a44,#191930)', border: '1px solid rgba(255,255,255,.1)' }}>
      <Lock size={22} stroke="rgba(255,255,255,.4)" strokeWidth={2} />
      {requirement && <span className="text-[8.5px] uppercase tracking-wide text-gray-500">{requirement}</span>}
    </div>
  );
  const current = state === 'current';
  return (
    <button onClick={onClick} className={base + ' hover:-translate-y-0.5'} style={{ width: 80, height: 80, background: current ? 'linear-gradient(180deg,#ffe24a,#dca21f)' : 'linear-gradient(180deg,#4a86d8,#1c4f8a)', boxShadow: current ? 'inset 0 1.5px 0 rgba(255,255,255,.5),0 0 0 3px rgba(201,169,106,.3)' : 'inset 0 1.5px 0 rgba(255,255,255,.4),0 8px 18px -8px rgba(0,0,0,.6)', animation: current ? 'cdSpinP 0s' : 'none' }}>
      <span style={{ fontFamily: "'Bungee',sans-serif", fontSize: 26, color: current ? '#3a2a08' : '#fff' }}>{number}</span>
      {current ? <span className="text-[8.5px] uppercase tracking-wide" style={{ color: '#5a3e08' }}>{tr('levelSelect.playNow', 'Play now')}</span>
        : <span className="flex gap-0.5">{[0, 1, 2].map(i => <Star key={i} size={11} fill={i < stars ? '#ffd86b' : 'rgba(0,0,0,.25)'} stroke="none" />)}</span>}
    </button>
  );
}

export default { GlassModal, GlassToast, BrandedLoader, SkeletonCard, EmptyState, ConfirmDialog, NoLivesModal, SettingsPanel, DailyReward, AccountSyncModal, NameChangeModal, InstallSheet, ShopFilterBar, BuyConfirm, LevelTile };
