// src/settings/appSettings.ts
// Configurações globais da aplicação (persistidas no AsyncStorage).
export type ServerMode = 'online' | 'local';
export const ONLINE_STRAPI_BASE_URL = 'https://harmonious-sparkle-6f66d8603f.strapiapp.com';
const LEGACY_ONLINE_URLS = ['https://beneficial-birds-f73c5d611d.strapiapp.com'];

export interface AppSettings {
  // Preferências do utilizador
  notifications: boolean;
  theme: string; // 'light' | 'dark' (ou outros temas da app)
  saveOrderHistory: boolean;

  // Configuração do servidor Strapi
  // mode: 'online' usa a URL online; 'local' usa IP + porta.
  serverMode: ServerMode;
  serverOnlineUrl: string;
  serverLocalIp: string;
  serverLocalPort: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  notifications: true,
  theme: 'dark',
  saveOrderHistory: true,
  serverMode: 'online',
  serverOnlineUrl: ONLINE_STRAPI_BASE_URL,
  serverLocalIp: '192.168.0.0',
  serverLocalPort: 1337,
};

const normalizeUrl = (url: string) => url.trim().replace(/\/+$/, '');

export const migrateAppSettings = (settings: AppSettings): AppSettings => {
  const currentOnlineUrl = normalizeUrl(settings.serverOnlineUrl || '');
  const isLegacyUrl = LEGACY_ONLINE_URLS.some(
    (url) => normalizeUrl(url) === currentOnlineUrl
  );

  if (!currentOnlineUrl || isLegacyUrl) {
    return {
      ...settings,
      serverOnlineUrl: ONLINE_STRAPI_BASE_URL,
    };
  }

  return settings;
};
