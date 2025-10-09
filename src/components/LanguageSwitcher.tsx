import { useState, useEffect } from 'react';
import { useTranslationContext } from '../contexts/TranslationContext';

// Declare Google Translate API on window object
declare global {
  interface Window {
    google: any;
  }
}

const LanguageSwitcher = () => {
  const { currentLanguage, changeLanguage } = useTranslationContext();
  const [translatorReady, setTranslatorReady] = useState(false);

  useEffect(() => {
    // Check if Google Translate is loaded
    const checkTranslator = setInterval(() => {
      if (typeof window.google !== 'undefined' && window.google.translate) {
        clearInterval(checkTranslator);
        setTranslatorReady(true);
      }
    }, 100);

    // Clean up interval after 5 seconds if not loaded
    const timeout = setTimeout(() => {
      clearInterval(checkTranslator);
    }, 5000);

    return () => {
      clearInterval(checkTranslator);
      clearTimeout(timeout);
    };
  }, []);

  const switchLanguage = () => {
    const newLanguage = currentLanguage === 'en' ? 'ru' : 'en';
    
    // Change language in our context
    changeLanguage(newLanguage);

    // Use Google Translate API to change the page language
    if (typeof window.google !== 'undefined' && window.google.translate) {
      // Find the Google Translate select element and change its value
      const select = document.querySelector('.goog-te-combo') as HTMLSelectElement;
      if (select) {
        select.value = newLanguage;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  };

  return (
    <button
      onClick={switchLanguage}
      className="fixed top-4 right-4 z-50 flex items-center justify-center bg-white/20 backdrop-blur-lg rounded-full p-3 shadow-lg hover:bg-white/30 transition-all duration-300 border border-white/30"
      aria-label="Switch language"
    >
      <div className="flex items-center space-x-1">
        <span className={`text-sm font-medium ${currentLanguage === 'en' ? 'text-white' : 'text-gray-300'}`}>EN</span>
        <div className="w-8 h-5 rounded-sm bg-white flex items-center justify-center">
          <div className={`w-3 h-3 rounded-full transition-all duration-300 ${currentLanguage === 'en' ? 'bg-blue-500 translate-x-1' : 'bg-red-500 -translate-x-1'}`}></div>
        </div>
        <span className={`text-sm font-medium ${currentLanguage === 'ru' ? 'text-white' : 'text-gray-300'}`}>RU</span>
      </div>
    </button>
  );
};

export default LanguageSwitcher;