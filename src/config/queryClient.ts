// src/config/queryClient.ts
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutos - dados considerados frescos
      cacheTime: 10 * 60 * 1000, // 10 minutos - tempo em cache
      retry: 1,
      refetchOnWindowFocus: false, // Não recarregar ao focar na janela
      refetchOnMount: false, // Não recarregar ao montar se já tem cache
    },
  },
});
