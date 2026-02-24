// src/helpers/hooks/useAppSettings.ts
// Hook responsável por carregar e persistir as configurações globais da app.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  migrateAppSettings,
  type AppSettings,
} from '../../settings/appSettings';

// Chave única para o AsyncStorage (compartilhada com o backend de configurações).
const STORAGE_KEY = '@app_settings';

export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  // Carregar configurações salvas (merge com defaults).
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const merged = migrateAppSettings({
            ...DEFAULT_SETTINGS,
            ...JSON.parse(saved),
          });
          setSettings(merged);

          if (JSON.stringify(merged) !== saved) {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          }
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Atualizar uma configuração e persistir no armazenamento local.
  const updateSetting = async <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  return { settings, updateSetting, loading };
}
