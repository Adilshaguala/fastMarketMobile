// src/contexts/app-settings-context.tsx
// Contexto global para acessar e atualizar configurações da app.
import { createContext, useContext, type ReactNode } from 'react';
import { useAppSettings } from '../helpers/hooks/useAppSettings';

type AppSettingsContextValue = ReturnType<typeof useAppSettings>;

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

export const AppSettingsProvider = ({ children }: { children: ReactNode }) => {
  const value = useAppSettings();
  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(AppSettingsContext);
  if (!context) {
    throw new Error('useSettings deve ser usado dentro de AppSettingsProvider');
  }
  return context;
};
