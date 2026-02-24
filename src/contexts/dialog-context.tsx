import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Image, View } from 'react-native';
import { Button, Dialog } from 'heroui-native';
import { useColors } from '@/src/func/cores';

type DialogVariant = 'success' | 'danger' | 'warning' | 'info';

type DialogAction = {
  label: string;
  variant?: 'primary' | 'secondary' | 'tertiary' | 'danger' | 'danger-soft';
  onPress?: () => void | Promise<void>;
  autoClose?: boolean;
};

type DialogOptions = {
  title: string;
  description?: string;
  variant?: DialogVariant;
  actions?: DialogAction[];
  showClose?: boolean;
};

interface DialogContextValue {
  show: (options: DialogOptions) => void;
  success: (options: Omit<DialogOptions, 'variant'>) => void;
  danger: (options: Omit<DialogOptions, 'variant'>) => void;
  warning: (options: Omit<DialogOptions, 'variant'>) => void;
  info: (options: Omit<DialogOptions, 'variant'>) => void;
  close: () => void;
}

const iconMap: Record<DialogVariant, any> = {
  success: require('@/assets/images/icons/success.png'),
  danger: require('@/assets/images/icons/error.png'),
  warning: require('@/assets/images/icons/warning.png'),
  info: require('@/assets/images/icons/info.png'),
};

const DialogContext = createContext<DialogContextValue | undefined>(undefined);

let dialogRef: DialogContextValue | null = null;

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogOptions | null>(null);
  const colors = useColors();

  const close = useCallback(() => {
    setDialog(null);
  }, []);

  const show = useCallback((options: DialogOptions) => {
    setDialog({
      variant: 'info',
      showClose: true,
      ...options,
    });
  }, []);

  const value = useMemo<DialogContextValue>(
    () => ({
      show,
      success: (options) => show({ ...options, variant: 'success' }),
      danger: (options) => show({ ...options, variant: 'danger' }),
      warning: (options) => show({ ...options, variant: 'warning' }),
      info: (options) => show({ ...options, variant: 'info' }),
      close,
    }),
    [close, show]
  );

  useEffect(() => {
    dialogRef = value;
    return () => {
      if (dialogRef === value) {
        dialogRef = null;
      }
    };
  }, [value]);

  const variant = dialog?.variant ?? 'info';
  const actions = dialog?.actions?.length
    ? dialog.actions
    : [
        {
          label: 'OK',
          variant: 'primary',
          autoClose: true,
        },
      ];

  const handleActionPress = async (action: DialogAction) => {
    if (action.onPress) {
      await action.onPress();
    }
    if (action.autoClose !== false) {
      close();
    }
  };

  return (
    <DialogContext.Provider value={value}>
      {children}
      <Dialog isOpen={!!dialog} onOpenChange={(open) => !open && close()}>
        <Dialog.Portal>
          <Dialog.Overlay className="bg-zinc-900/50 items-center justify-center" />
          <Dialog.Content className="w-[90%] max-w-sm self-center rounded-3xl bg-background px-5 py-6">
            <View className="items-center gap-3">
              <View
                className="items-center justify-center rounded-full p-3"
                style={{
                  backgroundColor:
                    variant === 'success'
                      ? `${colors.success}22`
                      : variant === 'danger'
                      ? `${colors.danger}22`
                      : variant === 'warning'
                      ? `${colors.warning}22`
                      : `${colors.accent}22`,
                }}
              >
                <Image
                  source={iconMap[variant]}
                  style={{ width: 36, height: 36 }}
                />
              </View>
              <View className="items-center gap-1">
                <Dialog.Title className="text-center text-lg font-semibold text-foreground">
                  {dialog?.title ?? ''}
                </Dialog.Title>
                {!!dialog?.description && (
                  <Dialog.Description className="text-center text-foreground/70">
                    {dialog?.description}
                  </Dialog.Description>
                )}
              </View>
            </View>

            <View className="mt-6 gap-2">
              {actions.map((action, index) => (
                <Button
                  key={`${action.label}-${index}`}
                  variant={action.variant ?? 'primary'}
                  onPress={() => handleActionPress(action)}
                  className="w-full"
                >
                  <Button.Label className="font-semibold">
                    {action.label}
                  </Button.Label>
                </Button>
              ))}
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </DialogContext.Provider>
  );
}

export function showGlobalDialog(options: DialogOptions) {
  dialogRef?.show(options);
}

export function useDialog() {
  const context = useContext(DialogContext);
  if (!context) {
    if (__DEV__) {
      console.warn('useDialog deve ser usado dentro de DialogProvider');
    }
    return {
      show: showGlobalDialog,
      success: (options: Omit<DialogOptions, 'variant'>) =>
        showGlobalDialog({ ...options, variant: 'success' }),
      danger: (options: Omit<DialogOptions, 'variant'>) =>
        showGlobalDialog({ ...options, variant: 'danger' }),
      warning: (options: Omit<DialogOptions, 'variant'>) =>
        showGlobalDialog({ ...options, variant: 'warning' }),
      info: (options: Omit<DialogOptions, 'variant'>) =>
        showGlobalDialog({ ...options, variant: 'info' }),
      close: () => {},
    };
  }
  return context;
}
