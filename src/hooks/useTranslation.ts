import { useState, useEffect } from 'react';
import locales, { Translations } from '../locales';

type NestedKeyOf<T> = T extends object
  ? { [K in keyof T]: K extends string ? `${K}` | `${K}.${NestedKeyOf<T[K]>}` : never }[keyof T]
  : never;

type TranslationKeys = NestedKeyOf<Translations>;

const getNestedValue = (obj: any, path: string): string => {
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
};

export const useTranslation = () => {
  const [currentLanguage, setCurrentLanguage] = useState<'en' | 'ru'>('en');

  useEffect(() => {
    // Check if there's a language preference in localStorage
    const savedLanguage = localStorage.getItem('language') as 'en' | 'ru' | null;
    if (savedLanguage) {
      setCurrentLanguage(savedLanguage);
    }
  }, []);

  const changeLanguage = (language: 'en' | 'ru') => {
    setCurrentLanguage(language);
    localStorage.setItem('language', language);
  };

  const t = (key: TranslationKeys, params?: Record<string, string | number>): string => {
    let translation = getNestedValue(locales[currentLanguage], key as string);
    
    // If translation not found, fallback to English
    if (!translation) {
      translation = getNestedValue(locales.en, key as string);
    }
    
    // Replace parameters in the translation string
    if (params) {
      Object.keys(params).forEach(param => {
        translation = translation.replace(`{${param}}`, String(params[param]));
      });
    }
    
    return translation || key;
  };

  return { t, changeLanguage, currentLanguage };
};