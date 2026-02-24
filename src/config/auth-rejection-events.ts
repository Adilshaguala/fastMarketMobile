export type AuthRejectionEvent = {
  status: 401 | 403;
  endpoint?: string;
  message?: string;
  at: number;
};

type AuthRejectionListener = (event: AuthRejectionEvent) => void;

const listeners = new Set<AuthRejectionListener>();

export const subscribeAuthRejection = (listener: AuthRejectionListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const emitAuthRejection = (
  event: Omit<AuthRejectionEvent, 'at'>
) => {
  const now = Date.now();
  const payload: AuthRejectionEvent = {
    ...event,
    at: now,
  };

  listeners.forEach((listener) => {
    try {
      listener(payload);
    } catch (error) {
      console.warn('Erro ao notificar rejeicao de autenticacao:', error);
    }
  });
};
