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

  // Load translations for a language
  const loadTranslations = async (langCode) => {
    if (translationCache[langCode]) {
      return translationCache[langCode];
    }

    try {
      const response = await import(`../locales/${langCode}.json`);
      translationCache[langCode] = response.default;
      return response.default;
    } catch (error) {
      console.error(`Failed to load translations for ${langCode}:`, error);
      // Fallback to English if loading fails
      if (langCode !== 'en') {
        return loadTranslations('en');
      }
      return {};
    }
  };

  // Initialize language from localStorage only (no auto-detection)
  useEffect(() => {
    const initializeLanguage = async () => {
      // Check localStorage first
      const savedLanguage = localStorage.getItem('gameLanguage');
      
      // Default to English if no saved language
      const langToLoad = savedLanguage || 'en';

      // Load translations
      const trans = await loadTranslations(langToLoad);
      setTranslations(trans);
      setCurrentLanguage(langToLoad);
      setLoading(false);
    };

    initializeLanguage();
  }, []);

  // Change language
  const changeLanguage = async (langCode) => {
    if (!LANGUAGES[langCode]) return;
    
    setLoading(true);
    const trans = await loadTranslations(langCode);
    setTranslations(trans);
    setCurrentLanguage(langCode);
    localStorage.setItem('gameLanguage', langCode);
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