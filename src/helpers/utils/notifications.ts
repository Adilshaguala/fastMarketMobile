import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { DEFAULT_SETTINGS } from '@/src/settings/appSettings';
import type { EstadoPedido, PedidoProps } from '@/src/components/Props';

const SETTINGS_STORAGE_KEY = '@app_settings';
const isExpoGo = Constants.appOwnership === 'expo';
const ORDER_STATUS_CATEGORY = 'order-status';
export const notificationsSupported = !isExpoGo;

let notificationsModule: typeof import('expo-notifications') | null = null;

const getNotifications = async () => {
  if (isExpoGo) return null;
  if (!notificationsModule) {
    notificationsModule = await import('expo-notifications');
  }
  return notificationsModule;
};

export const configureNotifications = async () => {
  if (isExpoGo) return;
  const Notifications = await getNotifications();
  if (!Notifications) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

  await Notifications.setNotificationCategoryAsync(ORDER_STATUS_CATEGORY, [
    {
      identifier: 'view',
      buttonTitle: 'Ver',
      options: {
        opensAppToForeground: true,
      },
    },
  ]);
};

const shouldNotify = async () => {
  try {
    const saved = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
    if (saved) {
      const settings = { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      return Boolean(settings.notifications);
    }
  } catch {
    // ignore
  }
  return Boolean(DEFAULT_SETTINGS.notifications);
};

export const ensureNotificationPermissions = async () => {
  if (isExpoGo) return false;
  const enabled = await shouldNotify();
  if (!enabled) return false;

  const Notifications = await getNotifications();
  if (!Notifications) return false;

  const { status } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return true;

  const request = await Notifications.requestPermissionsAsync();
  return request.status === 'granted';
};

const statusLabels: Record<EstadoPedido, { title: string; body: string; variant: 'success' | 'danger' | 'info' }> = {
  pendente: {
    title: 'Pedido confirmado',
    body: 'O seu pedido foi recebido.',
    variant: 'info',
  },
  'em preparação': {
    title: 'Pedido em preparação',
    body: 'O restaurante está preparando o seu pedido.',
    variant: 'info',
  },
  pronto: {
    title: 'Pedido pronto',
    body: 'O seu pedido está pronto para sair.',
    variant: 'success',
  },
  'a caminho': {
    title: 'Pedido a caminho',
    body: 'O seu pedido está a caminho.',
    variant: 'info',
  },
  entregue: {
    title: 'Pedido entregue',
    body: 'O seu pedido chegou. Bom apetite!',
    variant: 'success',
  },
  cancelado: {
    title: 'Pedido cancelado',
    body: 'O seu pedido foi cancelado.',
    variant: 'danger',
  },
};

export const getStatusLabel = (estado: EstadoPedido) => statusLabels[estado];

export const sendLocalNotification = async (title: string, body: string, data?: Record<string, any>) => {
  if (isExpoGo) return;
  const enabled = await shouldNotify();
  if (!enabled) return;

  const Notifications = await getNotifications();
  if (!Notifications) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      categoryIdentifier: ORDER_STATUS_CATEGORY,
    },
    trigger: null,
  });
};

export const addNotificationResponseListener = async (handler: (response: any) => void) => {
  if (isExpoGo) return null;
  const Notifications = await getNotifications();
  if (!Notifications) return null;
  return Notifications.addNotificationResponseReceivedListener(handler);
};

export const notifyOrderStatusChange = async (pedido: PedidoProps, previousStatus?: EstadoPedido) => {
  if (!pedido.estado || pedido.estado === previousStatus) return;

  const config = statusLabels[pedido.estado];
  if (!config) return;

  const restauranteNome = pedido.restaurante?.nome ? ` - ${pedido.restaurante.nome}` : '';
  const title = `${config.title}${restauranteNome}`;
  const body = config.body;

  await sendLocalNotification(title, body, {
    pedidoId: pedido.documentId,
    estado: pedido.estado,
  });
};
