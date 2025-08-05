import React, { createContext, useState, useContext, useEffect } from 'react';

export const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  // Initialize language state from localStorage or default to 'en'
  const [language, setLanguage] = useState(() => {
    try {
      // Get from localStorage or default to 'en'
      const savedLanguage = localStorage.getItem('preferredLanguage');
      return savedLanguage ? savedLanguage : 'en';
    } catch (error) {
      // In case localStorage is not available
      console.error('Error accessing localStorage:', error);
      return 'en';
    }
  });

  // Save to localStorage whenever language changes
  useEffect(() => {
    try {
      localStorage.setItem('preferredLanguage', language);
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  }, [language]);

  const toggleLanguage = () => {
    setLanguage((prevLanguage) => (prevLanguage === 'en' ? 'ur' : 'en'));
  };

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
