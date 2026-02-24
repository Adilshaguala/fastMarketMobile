import AsyncStorage from '@react-native-async-storage/async-storage';
import { PedidoProps } from '@/src/components/Props';
import { buscarHistoricoPedidos, buscarPedidosSubmetidosAtivos, getUserData } from '@/src/config/confStrapi';
import { showGlobalFeedback } from '@/src/contexts/feedback-context';
import { showGlobalDialog } from '@/src/contexts/dialog-context';
import { useSettings } from '@/src/contexts/app-settings-context';
import { getStatusLabel, notifyOrderStatusChange } from '@/src/helpers/utils/notifications';
import { useThemeColor } from 'heroui-native';
import { Eye } from 'lucide-react-native';
import { AppState, Linking } from 'react-native';
import { createElement, useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'expo-router';

const STATUS_CACHE_KEY = '@orders_status_cache_v1';

export function usePedidos() {
  const router = useRouter();
  const colorForeground = useThemeColor('foreground');
  const { settings } = useSettings();
  const [pedidosAtivos, setPedidosAtivos] = useState<PedidoProps[]>([]);
  const [historico, setHistorico] = useState<PedidoProps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  const detectarMudancas = useCallback(async (pedidos: PedidoProps[]) => {
    try {
      const raw = await AsyncStorage.getItem(STATUS_CACHE_KEY);
      const cache: Record<string, string> = raw ? JSON.parse(raw) : {};
      const nextCache: Record<string, string> = { ...cache };

      for (const pedido of pedidos) {
        const previous = cache[pedido.documentId];
        const statusChanged = Boolean(previous && previous !== pedido.estado);
        const shouldNotifyFirstSeen =
          !previous &&
          (pedido.estado === 'em preparação' ||
            pedido.estado === 'pronto' ||
            pedido.estado === 'a caminho');

        if (statusChanged || shouldNotifyFirstSeen) {
          const statusInfo = getStatusLabel(pedido.estado);
          if (statusInfo) {
            showGlobalFeedback({
              variant: statusInfo.variant,
              label: statusInfo.title,
              description: statusInfo.body,
              actions: [
                {
                  label: 'Ver',
                  icon: createElement(Eye, { size: 16, color: colorForeground }),
                  variant: 'tertiary',
                  onPress: () => {
                    router.push('/(home)/(tabs)/carrinho');
                  },
                },
              ],
            });
            await notifyOrderStatusChange(pedido, previous as any);
          }
          if (pedido.estado === 'entregue') {
            const telefone = pedido.restaurante?.telefone;
            showGlobalDialog({
              title: 'Pedido entregue',
              description: 'O seu pedido chegou. Confirma a entrega?',
              variant: 'success',
              actions: [
                {
                  label: 'Confirmar',
                  variant: 'primary',
                },
                {
                  label: 'Não confirmo',
                  variant: 'tertiary',
                  onPress: () => {
                    if (telefone) {
                      Linking.openURL(`tel:${telefone}`);
                      return;
                    }
                    showGlobalFeedback({
                      variant: 'warning',
                      label: 'Telefone indisponivel',
                      description: 'Não foi possível contactar o restaurante.',
                    });
                  },
                },
              ],
            });
          }
        }
        nextCache[pedido.documentId] = pedido.estado;
      }

      await AsyncStorage.setItem(STATUS_CACHE_KEY, JSON.stringify(nextCache));
    } catch (err) {
      console.warn('Falha ao verificar mudancas de pedidos.', err);
    }
  }, [colorForeground, router]);

  const carregar = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false;
    try {
      if (!silent && !hasLoadedRef.current) {
        setLoading(true);
      }
      setError(null);
      const user = await getUserData();

      if (user?.id) {
        const userId = String(user.id);
        const [ativos, hist] = await Promise.all([
          buscarPedidosSubmetidosAtivos(userId),
          settings.saveOrderHistory
            ? buscarHistoricoPedidos(userId)
            : Promise.resolve([] as PedidoProps[]),
        ]);

        setPedidosAtivos(ativos);
        setHistorico(hist);
        await detectarMudancas([...ativos, ...hist]);
        hasLoadedRef.current = true;
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar pedidos');
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [detectarMudancas, settings.saveOrderHistory]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void carregar({ silent: true });
      }
    });

    return () => subscription.remove();
  }, [carregar]);

  useEffect(() => {
    const POLL_INTERVAL_MS = 10000;
    const interval = setInterval(() => {
      void carregar({ silent: true });
    }, POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [carregar]);

  return {
    pedidosAtivos,
    historico,
    loading,
    error,
    recarregar: (silent?: boolean) => carregar({ silent }),
  };
}
