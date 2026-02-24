import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { Button, Toast, useToast } from 'heroui-native';
import * as Haptics from 'expo-haptics';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react-native';

type FeedbackVariant = 'success' | 'danger' | 'warning' | 'info';

type FeedbackAction = {
  label: string;
  icon?: ReactNode;
  variant?: 'primary' | 'secondary' | 'tertiary' | 'danger' | 'danger-soft' | 'ghost';
  onPress?: () => void | Promise<void>;
  autoClose?: boolean;
};

type FeedbackBaseOptions = {
  label: string;
  description?: string;
  duration?: number | 'persistent';
  icon?: ReactNode;
  actions?: FeedbackAction[];
  withHaptics?: boolean;
  hapticsType?: Haptics.NotificationFeedbackType;
};

type FeedbackShowOptions = FeedbackBaseOptions & {
  variant?: FeedbackVariant;
};

interface FeedbackContextValue {
  show: (options: FeedbackShowOptions) => void;
  success: (options: FeedbackBaseOptions) => void;
  danger: (options: FeedbackBaseOptions) => void;
  warning: (options: FeedbackBaseOptions) => void;
  info: (options: FeedbackBaseOptions) => void;
}

const iconColorMap: Record<FeedbackVariant, string> = {
  success: '#22c55e',
  danger: '#ef4444',
  warning: '#f59e0b',
  info: '#0ea5e9',
};
const FEEDBACK_ICON_SIZE = 24;

const hapticsMap: Record<FeedbackVariant, Haptics.NotificationFeedbackType> = {
  success: Haptics.NotificationFeedbackType.Success,
  danger: Haptics.NotificationFeedbackType.Error,
  warning: Haptics.NotificationFeedbackType.Warning,
  info: Haptics.NotificationFeedbackType.Success,
};

const toastVariantMap: Record<
  FeedbackVariant,
  'default' | 'accent' | 'success' | 'warning' | 'danger'
> = {
  success: 'success',
  danger: 'danger',
  warning: 'warning',
  info: 'accent',
};

const FeedbackContext = createContext<FeedbackContextValue | undefined>(
  undefined
);

let feedbackRef: FeedbackContextValue | null = null;

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();

  const show = useCallback(
    (options: FeedbackShowOptions) => {
      const variant = options.variant ?? 'info';
      const toastVariant = toastVariantMap[variant];
      const iconColor = iconColorMap[variant];
      const defaultIcon =
        variant === 'success' ? (
          <CheckCircle2 size={FEEDBACK_ICON_SIZE} color={iconColor} />
        ) : variant === 'danger' ? (
          <XCircle size={FEEDBACK_ICON_SIZE} color={iconColor} />
        ) : variant === 'warning' ? (
          <AlertTriangle size={FEEDBACK_ICON_SIZE} color={iconColor} />
        ) : (
          <Info size={FEEDBACK_ICON_SIZE} color={iconColor} />
        );
      const icon = options.icon ?? defaultIcon;
      const actions = options.actions ?? [];
      const hasActions = actions.length > 0;

      toast.show({
        duration: options.duration,
        component: (props) => (
          <Toast
            {...props}
            variant={toastVariant}
            placement="top"
            className="self-center w-[92%] max-w-md"
          >
            <View className="flex-row items-start gap-3">
              {icon && <View className="mt-0.5">{icon}</View>}
              <View className="flex-1">
                <Toast.Title className="text-foreground">
                  {options.label}
                </Toast.Title>
                {!!options.description && (
                  <Toast.Description className="text-foreground/70">
                    {options.description}
                  </Toast.Description>
                )}
              </View>
              {!hasActions ? <Toast.Close /> :
                <View className="mt-3 flex-row items-center justify-end gap-2">
                  {actions.map((action, index) => (
                    <Toast.Action
                      key={`${action.label}-${index}`}
                      variant={action.variant ?? 'tertiary'}
                      onPress={async () => {
                        if (action.onPress) {
                          await action.onPress();
                        }
                        if (action.autoClose !== false && props.hide && props.id) {
                          props.hide(props.id);
                        }
                      }}
                    >
                      {action.icon ? (
                        <View className="flex-row items-center gap-1.5">
                          {action.icon}
                          <Button.Label className="font-semibold">
                            {action.label}
                          </Button.Label>
                        </View>
                      ) : (
                        action.label
                      )}
                    </Toast.Action>
                  ))}
                </View>
              }
            </View>
          </Toast>
        ),
      });

      const shouldHaptics = options.withHaptics ?? true;
      if (shouldHaptics) {
        const hapticsType = options.hapticsType ?? hapticsMap[variant];
        void Haptics.notificationAsync(hapticsType);
      }
    },
    [toast]
  );

  const value = useMemo<FeedbackContextValue>(
    () => ({
      show,
      success: (options) => show({ ...options, variant: 'success' }),
      danger: (options) => show({ ...options, variant: 'danger' }),
      warning: (options) => show({ ...options, variant: 'warning' }),
      info: (options) => show({ ...options, variant: 'info' }),
    }),
    [show]
  );

  useEffect(() => {
    feedbackRef = value;
    return () => {
      if (feedbackRef === value) {
        feedbackRef = null;
      }
    };
  }, [value]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
    </FeedbackContext.Provider>
  );
}

export function showGlobalFeedback(options: FeedbackShowOptions) {
  feedbackRef?.show(options);
}

export function useFeedback() {
  const context = useContext(FeedbackContext);
  if (!context) {
    // Evita crash caso o provider ainda não esteja montado.
    // Em produção, isso garante que a app não quebre; em dev, exibe aviso.
    if (__DEV__) {
      console.warn('useFeedback deve ser usado dentro de FeedbackProvider');
    }
    const fallbackShow = (options: FeedbackShowOptions) => {
      showGlobalFeedback(options);
    };
    return {
      show: fallbackShow,
      success: (options: FeedbackBaseOptions) =>
        fallbackShow({ ...options, variant: 'success' }),
      danger: (options: FeedbackBaseOptions) =>
        fallbackShow({ ...options, variant: 'danger' }),
      warning: (options: FeedbackBaseOptions) =>
        fallbackShow({ ...options, variant: 'warning' }),
      info: (options: FeedbackBaseOptions) =>
        fallbackShow({ ...options, variant: 'info' }),
    };
  }
  return context;
}
