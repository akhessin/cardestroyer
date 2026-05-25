import React from 'react';

/**
 * Top-level React error boundary.
 *
 * Why this exists (v1.9.0): the level-41 bug (a ReferenceError in
 * the cosmicNebula bg renderer) lived silently for months because
 * the game loop was the only thing throwing, and there was nothing
 * upstream to catch a render-time failure. This component:
 *
 *  1. Catches render-time errors from anywhere in the tree.
 *  2. Stores the last 20 caught errors in localStorage so they're
 *     recoverable when the player reports "the game broke once".
 *  3. Shows a friendly fallback UI with a "Reload" CTA — never a
 *     blank screen again.
 *
 * Recover the log from DevTools: `__cdReadAppErrors()`.
 */

const ERR_KEY = '__cd_app_err_log';

const recordError = (error, info) => {
  try {
    const raw = window.localStorage.getItem(ERR_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    arr.push({
      t: Date.now(),
      msg: String(error?.message || error).slice(0, 500),
      stack: String(error?.stack || '').slice(0, 2000),
      componentStack: String(info?.componentStack || '').slice(0, 2000),
      url: window.location.href,
      ua: navigator.userAgent.slice(0, 200),
    });
    while (arr.length > 20) arr.shift();
    window.localStorage.setItem(ERR_KEY, JSON.stringify(arr));
  } catch (_) { /* localStorage may be unavailable */ }
};

if (typeof window !== 'undefined') {
  window.__cdReadAppErrors = () => {
    try {
      const raw = window.localStorage.getItem(ERR_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) { return []; }
  };
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unknown error' };
  }

  componentDidCatch(error, info) {
    recordError(error, info);
    // Also surface it to the console so dev tools catch it
    // (the Safari demote logic upstream won't touch this).
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary]', error, info?.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetGame = () => {
    try {
      // Clear app state but PRESERVE the error log so it can be inspected later
      const errLog = window.localStorage.getItem(ERR_KEY);
      const safariLog = window.localStorage.getItem('__cd_safari_err_log');
      window.localStorage.clear();
      if (errLog) window.localStorage.setItem(ERR_KEY, errLog);
      if (safariLog) window.localStorage.setItem('__cd_safari_err_log', safariLog);
    } catch (_) { /* ignore */ }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-gray-900 via-slate-900 to-gray-900 text-white p-6 z-[9999]"
        role="alert"
        aria-live="assertive"
      >
        <div
          className="max-w-md w-full rounded-2xl border border-white/10 p-8 text-center"
          style={{
            background: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06) inset',
          }}
        >
          <div
            className="mx-auto mb-4 w-16 h-16 rounded-full flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #FF4757, #ff6b6b)' }}
            aria-hidden="true"
          >
            <span className="text-3xl">!</span>
          </div>
          <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Bungee', cursive" }}>
            Something broke
          </h1>
          <p className="text-sm text-white/80 mb-6">
            Car Destroyer hit a snag. Your progress is saved — just reload.
          </p>
          <div className="flex flex-col gap-2">
            <button
              onClick={this.handleReload}
              className="w-full py-3 rounded-xl font-semibold text-white transition-[filter] hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
              style={{ background: 'linear-gradient(135deg, #FF4757, #ff6b6b)' }}
            >
              Reload
            </button>
            <button
              onClick={this.handleResetGame}
              className="w-full py-2 rounded-xl text-sm text-white/70 hover:text-white transition-[color] focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
            >
              Reset local data and reload
            </button>
            <p className="text-[10px] text-white/40 mt-3">
              Diagnostics saved to <code>localStorage</code> · open DevTools and run{' '}
              <code>__cdReadAppErrors()</code>
            </p>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
