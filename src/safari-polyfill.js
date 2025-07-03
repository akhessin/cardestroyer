// Safari polyfill for Firebase CORS issues
if (typeof window !== 'undefined' && /^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
  // Override fetch for Firebase endpoints
  const originalFetch = window.fetch;
  window.fetch = function(...args) {
    const url = args[0];
    
    // Check if this is a Firebase request that Safari might block
    if (typeof url === 'string' && url.includes('firestore.googleapis.com')) {
      // Add credentials and mode to help with CORS
      if (args[1]) {
        args[1].credentials = 'omit';
        args[1].mode = 'cors';
      } else {
        args[1] = { credentials: 'omit', mode: 'cors' };
      }
    }
    
    return originalFetch.apply(this, args).catch(error => {
      // If Safari blocks the request, log it but don't crash
      if (error.message && error.message.includes('access control checks')) {
        console.warn('Safari CORS error for:', url);
        // Let the error propagate so the app can handle it properly
        throw error;
      }
      throw error;
    });
  };
}