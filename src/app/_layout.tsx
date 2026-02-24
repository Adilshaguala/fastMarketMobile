import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Redirect, Slot, useRouter } from 'expo-router';
import { HeroUINativeProvider } from 'heroui-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  KeyboardAvoidingView,
  KeyboardProvider,
} from 'react-native-keyboard-controller';
import {
  configureReanimatedLogger,
  ReanimatedLogLevel,
} from 'react-native-reanimated';
import '../../global.css';
import { AppThemeProvider } from '../contexts/app-theme-context';
import MinhaInformacao from './(home)/minhainformacao';
import Auth from './(auth)/auth';
import { AppSettingsProvider, useSettings } from '../contexts/app-settings-context';
import { AuthProvider, useAuth } from '../config/AuthContext';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { queryClient } from '../config/queryClient';
import { CarrinhoProvider, useCarrinho } from '../contexts/carrinhoContext';
import { useAppTheme, type ThemeName } from '../contexts/app-theme-context';
import { FeedbackProvider } from '../contexts/feedback-context';
import { DialogProvider, useDialog } from '../contexts/dialog-context';
import { addNotificationResponseListener, configureNotifications, ensureNotificationPermissions, notificationsSupported } from '../helpers/utils/notifications';
import { testarConexaoServidor } from '../config/confStrapi';
import { subscribeAuthRejection } from '../config/auth-rejection-events';
import OfflineChip from '../components/offline-chip';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { initSentry, Sentry } from '../config/sentry';

initSentry();

configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false,
});

/**
 * Component that wraps app content inside KeyboardProvider
 * Contains the contentWrapper and HeroUINativeProvider configuration
 */
function AppContent() {
  const contentWrapper = useCallback(
    (children: React.ReactNode) => (
      <KeyboardAvoidingView
        pointerEvents="box-none"
        behavior="padding"
        keyboardVerticalOffset={12}
        className="flex-1"
      >
        {children}
      </KeyboardAvoidingView>
    ),
    []
  );
  const insets = useSafeAreaInsets();
  const [isServerOnline, setIsServerOnline] = useState(true);
  const [showOnlineChip, setShowOnlineChip] = useState(false);
  const onlineTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastOnlineRef = useRef<boolean>(true);
  // Sincroniza o tema atual com as configurações persistidas.
  const SettingsThemeBridge = () => {
    const { settings, updateSetting, loading } = useSettings();
    const { currentTheme, setTheme } = useAppTheme();
    const isSyncingFromSettings = useRef(false);
    const lastSettingsTheme = useRef<string | null>(null);

    // 1) Aplica o tema salvo no runtime (somente quando settings mudam).
    useEffect(() => {
      if (loading) return;
      // Só reage quando o valor salvo realmente muda.
      if (settings.theme === lastSettingsTheme.current) return;
      lastSettingsTheme.current = settings.theme;

      if (settings.theme && settings.theme !== currentTheme) {
        // Marca que a mudança veio do storage para evitar loop.
        isSyncingFromSettings.current = true;
        setTheme(settings.theme as ThemeName);
      }
    }, [loading, settings.theme, currentTheme, setTheme]);

    // 2) Se o tema mudar em runtime (toggle), persiste no storage.
    useEffect(() => {
      if (loading) return;
      if (settings.theme !== currentTheme) {
        // Evita gravar de volta quando a mudança veio do storage.
        if (isSyncingFromSettings.current) {
          isSyncingFromSettings.current = false;
          return;
        }
        updateSetting('theme', currentTheme);
      }
    }, [loading, settings.theme, currentTheme, updateSetting]);

    return null;
  };

  const NotificationsBridge = () => {
    const { settings, loading } = useSettings();
    const router = useRouter();

    useEffect(() => {
      if (!notificationsSupported) return;
      void configureNotifications();
    }, []);

    useEffect(() => {
      if (!notificationsSupported) return;
      if (loading) return;
      if (settings.notifications) {
        void ensureNotificationPermissions();
      }
    }, [loading, settings.notifications]);

    useEffect(() => {
      if (!notificationsSupported) return;
      let subscription: { remove: () => void } | null = null;

      (async () => {
        subscription = await addNotificationResponseListener((response) => {
          const category = response?.notification?.request?.content?.categoryIdentifier;
          if (category === 'order-status') {
            router.push('/(home)/(tabs)/carrinho');
          }
        });
      })();

      return () => {
        subscription?.remove();
      };
    }, [router]);

    return null;
  };

  const ServerHealthBridge = () => {
    const { settings, loading } = useSettings();
    const dialog = useDialog();
    const router = useRouter();
    const lastStatusRef = useRef<boolean | null>(null);
    const dialogOpenRef = useRef(false);

    const checkConnection = useCallback(async () => {
      if (loading) return;
      if (settings.serverMode !== 'local') {
        lastStatusRef.current = true;
        setIsServerOnline(true);
        return;
      }

      const ok = await testarConexaoServidor(4000);
      setIsServerOnline(ok);
      if (ok) {
        lastStatusRef.current = true;
        dialogOpenRef.current = false;
        dialog.close();
        return;
      }

      if (lastStatusRef.current === false || dialogOpenRef.current) return;
      lastStatusRef.current = false;
      dialogOpenRef.current = true;

      dialog.show({
        title: 'Sem conexão',
        description: 'Não foi possível conectar ao servidor local.',
        variant: 'warning',
        actions: [
          {
            label: 'Alterar IP',
            variant: 'primary',
            onPress: () => {
              dialogOpenRef.current = false;
              router.push('/(home)/(tabs)/perfil');
            },
          },
          {
            label: 'Fechar',
            variant: 'tertiary',
            onPress: () => {
              dialogOpenRef.current = false;
            },
          },
        ],
      });
    }, [dialog, loading, router, settings.serverMode]);

    useEffect(() => {
      void checkConnection();
    }, [checkConnection]);

    useEffect(() => {
      if (loading) return;
      const interval = setInterval(() => {
        void checkConnection();
      }, 10000);

      return () => clearInterval(interval);
    }, [checkConnection, loading]);

    return null;
  };

  const OnlineSyncBridge = ({ online }: { online: boolean }) => {
    const queryClient = useQueryClient();
    const { recarregar } = useCarrinho();
    const wasOnlineRef = useRef<boolean | null>(null);

    useEffect(() => {
      if (wasOnlineRef.current === false && online) {
        void recarregar(true);
        void queryClient.invalidateQueries({ queryKey: ['pratos'] });
        void queryClient.invalidateQueries({ queryKey: ['restaurantes'] });
      }
      wasOnlineRef.current = online;
    }, [online, queryClient, recarregar]);

    return null;
  };

  const AuthRejectionBridge = () => {
    const dialog = useDialog();
    const router = useRouter();
    const queryClient = useQueryClient();
    const { logout, isLoggedIn } = useAuth();
    const dialogOpenRef = useRef(false);

    useEffect(() => {
      if (!isLoggedIn) {
        dialogOpenRef.current = false;
      }
    }, [isLoggedIn]);

    useEffect(() => {
      const unsubscribe = subscribeAuthRejection((event) => {
        if (!isLoggedIn || dialogOpenRef.current) return;
        dialogOpenRef.current = true;

        const serverMessage = event.message?.trim();
        const description = serverMessage
          ? `${serverMessage} Faça logout e entre novamente.`
          : 'A requisição foi negada no servidor atual. Faça logout e entre novamente.';

        dialog.show({
          title: 'Sessão inválida',
          description,
          variant: 'warning',
          showClose: false,
          actions: [
            {
              label: 'Logout',
              variant: 'danger',
              onPress: async () => {
                try {
                  await logout();
                } catch (error) {
                  console.warn('Falha ao encerrar sessão após rejeição:', error);
                } finally {
                  queryClient.clear();
                  router.replace('/(auth)/auth');
                  dialogOpenRef.current = false;
                }
              },
            },
          ],
        });
      });

      return unsubscribe;
    }, [dialog, isLoggedIn, logout, queryClient, router]);

    return null;
  };

  useEffect(() => {
    if (isServerOnline) {
      if (lastOnlineRef.current === false) {
        setShowOnlineChip(true);
        if (onlineTimerRef.current) {
          clearTimeout(onlineTimerRef.current);
        }
        onlineTimerRef.current = setTimeout(() => {
          setShowOnlineChip(false);
        }, 10000);
      }
    } else {
      setShowOnlineChip(false);
    }
    lastOnlineRef.current = isServerOnline;

    return () => {
      if (onlineTimerRef.current) {
        clearTimeout(onlineTimerRef.current);
      }
    };
  }, [isServerOnline]);

  return (
    <AppThemeProvider>
      <AuthProvider>
        <AppSettingsProvider>
          <QueryClientProvider client={queryClient}>
            <CarrinhoProvider>
              <HeroUINativeProvider
                config={{
                  toast: {
                    contentWrapper,
                    defaultProps: {
                      placement: 'top',
                    },
                    insets: {
                      top: insets.top + 12,
                      left: 12,
                      right: 12,
                    },
                  },
                }}
              >
                <DialogProvider>
                  <FeedbackProvider>
                    <SettingsThemeBridge />
                    <NotificationsBridge />
                    <ServerHealthBridge />
                    <AuthRejectionBridge />
                    <OnlineSyncBridge online={isServerOnline} />
                    {(!isServerOnline || showOnlineChip) && (
                      <View
                        pointerEvents="none"
                        style={[styles.offlineChip, { top: insets.top + 8 }]}
                      >
                        <OfflineChip status={isServerOnline ? 'online' : 'offline'} />
                      </View>
                    )}
                    <Slot />
                  </FeedbackProvider>
                </DialogProvider>
              </HeroUINativeProvider>
            </CarrinhoProvider>
          </QueryClientProvider>
        </AppSettingsProvider>
      </AuthProvider>
    </AppThemeProvider >
  );
}

function Layout() {
  const fonts = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceMono: require('@/assets/fonts/SpaceMono-Regular.ttf'),
    RubikDirtRegular: require('@/assets/fonts/RubikDirt-Regular.ttf'),
    "QuickSand-Bold": require('@/assets/fonts/Quicksand-Bold.ttf'),
    "QuickSand-Medium": require('@/assets/fonts/Quicksand-Medium.ttf'),
    "QuickSand-Regular": require('@/assets/fonts/Quicksand-Regular.ttf'),
    "QuickSand-SemiBold": require('@/assets/fonts/Quicksand-SemiBold.ttf'),
    "QuickSand-Light": require('@/assets/fonts/Quicksand-Light.ttf'),
    "RubikDirt-Regular": require('@/assets/fonts/RubikDirt-Regular.ttf'),
    "OleoScript-Bold": require('@/assets/fonts/OleoScript-Bold.ttf'),
    "OleoScript-Regular": require('@/assets/fonts/OleoScript-Regular.ttf')
  });

  if (!fonts) {
    return null;
  }


  return (
    <GestureHandlerRootView style={styles.root} >
      <KeyboardProvider>
        <AppContent />
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

export default Sentry.wrap(Layout);

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  offlineChip: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
});
