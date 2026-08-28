import React, { createContext, useContext, useState, useEffect } from 'react';
import { strings } from '../i18n/strings';

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('swasthya_lang') || 'en';
  });

  useEffect(() => {
    localStorage.setItem('swasthya_lang', language);
    document.documentElement.lang = language;
  }, [language]);

  /**
   * Helper translation function that retrieves nested keys like 'dashboard.greeting'
   */
  const t = (path, fallback = '') => {
    const keys = path.split('.');
    let current = strings[language] || strings['en'];
    
    for (const key of keys) {
      if (current && current[key] !== undefined) {
        current = current[key];
      } else {
        // Fallback to English if key missing in current language
        let fallbackCurrent = strings['en'];
        for (const fbKey of keys) {
          if (fallbackCurrent && fallbackCurrent[fbKey] !== undefined) {
            fallbackCurrent = fallbackCurrent[fbKey];
          } else {
            return fallback || path;
          }
        }
        return fallbackCurrent || fallback || path;
      }
    }
    return current;
  };

  const changeLanguage = (langCode) => {
    if (strings[langCode]) {
      setLanguage(langCode);
    }
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, t, availableLanguages: ['en', 'te', 'hi'] }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

