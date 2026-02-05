// src/contexts/app-settings-context.tsx
import { createContext, useContext } from 'react';
import { useAppSettings } from '../helpers/hooks/useAppSettings';

const AppSettingsContext = createContext(null);

export const AppSettingsProvider = ({ children }) => {
  const value = useAppSettings();
  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  );
};

export const useSettings = () => useContext(AppSettingsContext);
