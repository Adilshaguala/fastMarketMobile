import * as Linking from 'expo-linking';

export const createDeepLink = (path: string) => {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return Linking.createURL(normalized);
};
