import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Redirect, Slot } from 'expo-router';
import { HeroUINativeProvider, ToastProvider } from 'heroui-native';
import { useCallback } from 'react';
import { StyleSheet } from 'react-native';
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
import { AppSettingsProvider } from '../contexts/app-settings-context';
import { AuthProvider } from '../config/AuthContext';
import { useAppSettings } from '../helpers/hooks/useAppSettings';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../config/queryClient';
import { CarrinhoProvider } from '../contexts/carrinhoContext';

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
  const value = useAppSettings();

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
                  },
                }}
              >
                <ToastProvider>
                  <Slot />
                </ToastProvider>
              </HeroUINativeProvider>
            </CarrinhoProvider>
          </QueryClientProvider>
        </AppSettingsProvider>
      </AuthProvider>
    </AppThemeProvider >
  );
}

export default function Layout() {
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

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
