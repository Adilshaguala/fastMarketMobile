import * as SecureStore from 'expo-secure-store';
import axios from 'axios';

const API_URL = 'https://harmonious-sparkle-6f66d8603f.strapiapp.com';

const api = axios.create({
  baseURL: API_URL,
});


api.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);


export const login = async (identifier, password) => {
  try {
    const response = await api.post('/auth/local', {
      identifier,
      password,
    });
    
    const { jwt, user } = response.data;
    
    await SecureStore.setItemAsync('userToken', jwt);
    await SecureStore.setItemAsync('userData', JSON.stringify(user));
    
    return { jwt, user };
  } catch (error) {
    console.error('Erro no login:', error.response?.data || error.message);
    throw error;
  }
};

// Logout
export const logout = async () => {
  await SecureStore.deleteItemAsync('userToken');
  await SecureStore.deleteItemAsync('userData');
};

// Verificar se está autenticado
export const isAuthenticated = async () => {
  const token = await SecureStore.getItemAsync('userToken');
  return !!token;
};

// Obter dados do utilizador
export const getUserData = async () => {
  const userData = await SecureStore.getItemAsync('userData');
  return userData ? JSON.parse(userData) : null;
};

// Obter token
export const getToken = async () => {
  return await SecureStore.getItemAsync('userToken');
};

export default api;
