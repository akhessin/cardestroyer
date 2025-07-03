// Safari CORS Error Suppression
// This script must be loaded as early as possible to catch all errors
(function() {
  'use strict';
  
  if (typeof window === 'undefined') return;
  
  // Store original console methods
  var originalError = window.console.error;
  var originalWarn = window.console.warn;
  var originalLog = window.console.log;
  
  // Helper to check if error should be suppressed
  function shouldSuppressError(str) {
    // Firebase CORS errors (harmless - Firebase falls back to polling)
    if (str.indexOf('Fetch API cannot load') !== -1 && 
        str.indexOf('firestore.googleapis.com') !== -1 && 
        str.indexOf('due to access control checks') !== -1) {
      return true;
    }
    
    // Chrome extension errors
    if (str.indexOf('Could not establish connection') !== -1 && 
        str.indexOf('Receiving end does not exist') !== -1) {
      return true;
    }
    
    // Firebase network errors that are handled internally
    if (str.indexOf('Failed to fetch') !== -1 && 
        str.indexOf('firestore.googleapis.com') !== -1) {
      return true;
    }
    
    return false;
  }
  
  // Override console.error
  window.console.error = function() {
    var args = Array.prototype.slice.call(arguments);
    var errorStr = args.map(function(arg) {
      if (typeof arg === 'string') return arg;
      if (arg && arg.message) return arg.message;
      if (arg && arg.toString) return arg.toString();
      return String(arg);
    }).join(' ');
    
    if (!shouldSuppressError(errorStr)) {
      originalError.apply(window.console, arguments);
    }
  };
  
  // Override console.warn (Safari sometimes uses this for CORS)
  window.console.warn = function() {
    var args = Array.prototype.slice.call(arguments);
    var warnStr = args.map(function(arg) {
      if (typeof arg === 'string') return arg;
      if (arg && arg.message) return arg.message;
      if (arg && arg.toString) return arg.toString();
      return String(arg);
    }).join(' ');
    
    if (!shouldSuppressError(warnStr)) {
      originalWarn.apply(window.console, arguments);
    }
  };
  
  // Some browsers might log CORS as regular log
  window.console.log = function() {
    var args = Array.prototype.slice.call(arguments);
    var logStr = args.map(function(arg) {
      if (typeof arg === 'string') return arg;
      if (arg && arg.message) return arg.message;
      if (arg && arg.toString) return arg.toString();
      return String(arg);
    }).join(' ');
    
    if (!shouldSuppressError(logStr)) {
      originalLog.apply(window.console, arguments);
    }
  };
  
  // Also intercept window.onerror for any uncaught errors
  var originalOnError = window.onerror;
  window.onerror = function(message, source, lineno, colno, error) {
    var errorStr = String(message);
    if (shouldSuppressError(errorStr)) {
      return true; // Prevent default error handling
    }
    if (originalOnError) {
      return originalOnError.apply(window, arguments);
    }
    return false;
  };
  
  // Intercept unhandledrejection events
  window.addEventListener('unhandledrejection', function(event) {
    var reason = event.reason;
    var errorStr = '';
    if (typeof reason === 'string') {
      errorStr = reason;
    } else if (reason && reason.message) {
      errorStr = reason.message;
    } else if (reason && reason.toString) {
      errorStr = reason.toString();
    }
    
    if (shouldSuppressError(errorStr)) {
      event.preventDefault();
    }
  });
})(); 