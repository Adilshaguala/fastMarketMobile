import { PedidoProps } from '@/src/components/Props';
import { buscarCarrinhoAtivo, buscarHistoricoPedidos, getUserData } from '@/src/config/confStrapi';
import { useState, useEffect, useCallback } from 'react';

export function usePedidos() {
  const [pedidosAtivos, setPedidosAtivos] = useState<PedidoProps[]>([]);
  const [historico, setHistorico] = useState<PedidoProps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const user = await getUserData();
      
      if (user?.id) {
        const [ativos, hist] = await Promise.all([
          buscarCarrinhoAtivo(user.id),
          buscarHistoricoPedidos(user.id),
        ]);
        
        // ✅ CORREÇÃO: buscarCarrinhoAtivo retorna PedidoProps | null
        // Precisamos converter para array
        setPedidosAtivos(ativos ? [ativos] : []);
        setHistorico(hist);
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar pedidos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  return {
    pedidosAtivos,
    historico,
    loading,
    error,
    recarregar: carregar,
  };
}