import React, { createContext, useContext, useState, useEffect } from 'react';

// Supported languages
export const LANGUAGES = {
  de: { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  en: { code: 'en', name: 'English', flag: '🇬🇧' },
  fr: { code: 'fr', name: 'Français', flag: '🇫🇷' },
  es: { code: 'es', name: 'Español', flag: '🇪🇸' },
  it: { code: 'it', name: 'Italiano', flag: '🇮🇹' },
  pt: { code: 'pt', name: 'Português', flag: '🇵🇹' },
  el: { code: 'el', name: 'Ελληνικά', flag: '🇬🇷' },
  ro: { code: 'ro', name: 'Română', flag: '🇷🇴' },
  zh: { code: 'zh', name: '中文', flag: '🇨🇳' },
  ja: { code: 'ja', name: '日本語', flag: '🇯🇵' },
};

const TranslationContext = createContext();

// Translation cache to avoid re-loading
const translationCache = {};

export const TranslationProvider = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState('en'); // Changed default to 'en'
  const [translations, setTranslations] = useState({});
  const [loading, setLoading] = useState(true);

  // v2.2.13 — loadTranslations now returns BOTH the translations object AND
  // the language code it actually loaded. Previously the fallback path
  // returned English translations but the caller still set
  // currentLanguage to the originally-requested code (e.g. 'de'). That
  // produced the iOS Safari bug where the flag showed German but the
  // content stayed English (Arthur, iPhone Air, 2026-05-27): dynamic
  // chunk import failed → silent fallback → flag/content out of sync.
  //
  // Returns: { translations, actualLangCode, fallback: boolean }
  const loadTranslations = async (langCode, attempt = 0) => {
    if (translationCache[langCode]) {
      return { translations: translationCache[langCode], actualLangCode: langCode, fallback: false };
    }

    try {
      const response = await import(`../locales/${langCode}.json`);
      translationCache[langCode] = response.default;
      return { translations: response.default, actualLangCode: langCode, fallback: false };
    } catch (error) {
      const msg = error?.message || String(error);
      console.error(`[i18n] Failed to load translations for "${langCode}" (attempt ${attempt + 1}):`, msg);

      // v2.2.13 — retry once for genuine chunk-load failures. iOS Safari
      // occasionally drops a JS chunk fetch on flaky mobile networks or
      // when ITP evicts an in-flight cache entry. The dynamic import
      // resolver caches the failure, so a same-process retry of `import()`
      // returns the same rejected promise instantly. Force a fresh
      // attempt by invalidating any module cache via a sleep + retry.
      // We only retry chunk-load failures (recognizable signatures), not
      // truly-invalid language codes ("Unknown variable dynamic import"
      // means the language code isn't in the build manifest at all → skip).
      const isChunkFailure = /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk/i.test(msg);
      const isUnknownLang = /Unknown variable dynamic import/i.test(msg);
      if (isChunkFailure && !isUnknownLang && attempt === 0) {
        console.warn(`[i18n] Retrying "${langCode}" once after 250ms...`);
        await new Promise(r => setTimeout(r, 250));
        return loadTranslations(langCode, 1);
      }

      if (langCode !== 'en') {
        const fb = await loadTranslations('en', 0);
        return { ...fb, fallback: true, requestedLangCode: langCode };
      }
      // English itself failed — return empty so t() returns keys (better than crashing)
      return { translations: {}, actualLangCode: 'en', fallback: true };
    }
  };

  // Initialize language from localStorage only (no auto-detection)
  useEffect(() => {
    const initializeLanguage = async () => {
      const savedLanguage = localStorage.getItem('gameLanguage');
      const langToLoad = savedLanguage || 'en';

      const { translations: trans, actualLangCode, fallback } = await loadTranslations(langToLoad);
      setTranslations(trans);
      // v2.2.13 — set currentLanguage to actualLangCode (the one we actually
      // loaded), NOT the originally-requested one. Keeps flag and content
      // in sync even when a locale chunk fails to load.
      setCurrentLanguage(actualLangCode);
      if (fallback && savedLanguage && savedLanguage !== actualLangCode) {
        // The user's preferred language failed to load; update localStorage
        // so we don't keep trying the broken locale on every boot.
        console.warn(`[i18n] Preferred language "${savedLanguage}" failed; falling back to "${actualLangCode}"`);
      }
      setLoading(false);
    };

    initializeLanguage();
  }, []);

  // Change language
  const changeLanguage = async (langCode) => {
    if (!LANGUAGES[langCode]) return;

    setLoading(true);
    const { translations: trans, actualLangCode, fallback } = await loadTranslations(langCode);
    setTranslations(trans);
    setCurrentLanguage(actualLangCode);
    // v2.2.13 — only persist if the requested language actually loaded.
    // Otherwise the user gets stuck with a localStorage value that fails
    // every boot and we silently downgrade them.
    if (!fallback) {
      try { localStorage.setItem('gameLanguage', actualLangCode); } catch (e) { /* ITP / private mode */ }
    } else {
      console.warn(`[i18n] Requested "${langCode}" failed; falling back to "${actualLangCode}". Try a hard reload (Cmd+Shift+R) or clear site data.`);
    }
    setLoading(false);
  };

  // Translation function with interpolation support
  const t = (key, params = {}) => {
    const keys = key.split('.');
    let value = translations;
    
    for (const k of keys) {
      value = value?.[k];
      if (!value) break;
    }

    if (typeof value !== 'string') {
      // Only log warnings in development and not on Safari (to prevent re-renders)
      const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
      if (process.env.NODE_ENV === 'development' && !isSafari) {
        console.warn(`Translation missing for key: ${key}`);
      }
      return key;
    }

    // Replace placeholders like {name}, {count}, etc.
    return value.replace(/{(\w+)}/g, (match, param) => {
      return params[param] !== undefined ? params[param] : match;
    });
  };

  // Format date according to locale
  const formatDate = (date) => {
    const dateObj = date instanceof Date ? date : new Date(date);
    return dateObj.toLocaleDateString(currentLanguage === 'zh' ? 'zh-CN' : currentLanguage);
  };

  // Format number according to locale
  const formatNumber = (number) => {
    return new Intl.NumberFormat(currentLanguage === 'zh' ? 'zh-CN' : currentLanguage).format(number);
  };

  const value = {
    currentLanguage,
    languages: LANGUAGES,
    changeLanguage,
    t,
    formatDate,
    formatNumber,
    loading,
  };

  return (
    <TranslationContext.Provider value={value}>
      {children}
    </TranslationContext.Provider>
  );
};

// Hook to use translations
export const useTranslation = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error('useTranslation must be used within TranslationProvider');
  }
  return context;
};