import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import {
  login as loginService,
  registrar as registrarService,
  logout as logoutService,
  getUserData,
  isAuthenticated,
} from './confStrapi';
import * as SecureStore from 'expo-secure-store';

interface User {
  id: number;
  documentId?: string;
  username: string;
  email: string;
  telefone?: string;
  endereco?: string;
  [key: string]: any;
}

interface AuthContextData {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  registrar: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
  isLoggedIn: boolean;
}

const AuthContext = createContext<AuthContextData | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const authenticated = await isAuthenticated();

      if (authenticated) {
        const userData = await getUserData();
        setUser(userData);
        await SecureStore.setItemAsync('userData', JSON.stringify(userData));
      }
    } catch (error) {
      console.error('Erro ao verificar autenticação:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const data = await loginService(email, password);
    setUser(data.user);
    await SecureStore.setItemAsync('userData', JSON.stringify(data.user));
  };

  const registrar = async (username: string, email: string, password: string) => {
    const data = await registrarService(username, email, password);
    setUser(data.user);
    await SecureStore.setItemAsync('userData', JSON.stringify(data.user));
  };

  const logout = async () => {
    await logoutService();
    setUser(null);
    await SecureStore.deleteItemAsync('userData');
  };

  const refreshUser = async () => {
    try {
      const storedUser = await SecureStore.getItemAsync('userData');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error);
    }
  };

  const updateUser = async (userData: Partial<User>) => {
    if (!user) return;

    const updatedUser = { ...user, ...userData };
    setUser(updatedUser);
    await SecureStore.setItemAsync('userData', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        registrar,
        logout,
        updateUser,
        refreshUser,
        isLoggedIn: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
};
