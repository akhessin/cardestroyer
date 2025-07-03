import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from '../i18n/TranslationContext';

const LanguageSelector = ({ onManualChange }) => {
  const { currentLanguage, languages, changeLanguage } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const closeTimeoutRef = useRef(null);
  const justOpenedRef = useRef(false);

  // Close dropdown when clicking outside - with improved handling
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Prevent immediate closing after opening
      if (justOpenedRef.current) {
        return;
      }
      
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      // Add a small delay before enabling outside click detection
      closeTimeoutRef.current = setTimeout(() => {
        document.addEventListener('mousedown', handleClickOutside);
        justOpenedRef.current = false;
      }, 100);
    }

    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggleOpen = (event) => {
    event.preventDefault();
    event.stopPropagation();
    
    if (!isOpen) {
      justOpenedRef.current = true;
    }
    setIsOpen(!isOpen);
  };

  const handleLanguageChange = (event, langCode) => {
    event.preventDefault();
    event.stopPropagation();
    
    if (onManualChange) {
      onManualChange(true);
    }
    changeLanguage(langCode);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={handleToggleOpen}
        className="flex items-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-all duration-200"
        aria-label="Select language"
        aria-expanded={isOpen}
      >
        <span className="text-2xl">{languages[currentLanguage].flag}</span>
        <span className="hidden sm:inline">{languages[currentLanguage].name}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[60]">
          {Object.entries(languages).map(([code, lang]) => (
            <button
              key={code}
              onClick={(event) => handleLanguageChange(event, code)}
              className={`w-full text-left px-3 py-2 hover:bg-gray-700 transition-colors flex items-center gap-2 ${
                code === currentLanguage ? 'bg-gray-700' : ''
              }`}
            >
              <span className="text-xl flex-shrink-0">{lang.flag}</span>
              <span className="text-white text-sm truncate flex-1">{lang.name}</span>
              {code === currentLanguage && (
                <span className="text-yellow-400 flex-shrink-0">✓</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSelector;