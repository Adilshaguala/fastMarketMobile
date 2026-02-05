import {
    adicionarItemPedido,
    atualizarQuantidadeItem,
    buscarTodosPedidosAtivos,
    criarPedido,
    getUserData,
    removerItemPedido,
    submeterPedido,
    buscarProdutoPorId,
    apagarPedido
} from "@/src/config/confStrapi";
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CarrinhoContextType, PedidoProps } from '../components/Props';

const CarrinhoContext = createContext<CarrinhoContextType | undefined>(undefined);

export function CarrinhoProvider({ children }: { children: React.ReactNode }) {
  const [pedidos, setPedidos] = useState<PedidoProps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const carregarCarrinho = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const user = await getUserData();
      if (user?.id) {
        // ✅ Buscar TODOS os pedidos ativos
        const pedidosAtivos = await buscarTodosPedidosAtivos(user.id);
        setPedidos(pedidosAtivos);
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar carrinho');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarCarrinho();
  }, [carregarCarrinho]);

  const adicionarItem = async (pratoId: string, restauranteId: string) => {
    try {
      const user = await getUserData();
      if (!user?.id) throw new Error('Usuário não autenticado');

      // ✅ Buscar informações do prato para obter o preço
      const prato = await buscarProdutoPorId(pratoId);
      if (!prato || !prato.preco) {
        throw new Error('Prato não encontrado ou sem preço');
      }

      // ✅ Procura pedido existente do mesmo restaurante que não foi submetido
      let pedidoExistente = pedidos.find(
        p => p.restaurante?.documentId === restauranteId && !p.submetido
      );

      let pedidoId: string;
      
      if (pedidoExistente) {
        pedidoId = pedidoExistente.documentId;
        
        // ✅ Verificar se o item já existe no pedido
        const itemExistente = pedidoExistente.itens.find(
          item => item.prato.documentId === pratoId
        );

        if (itemExistente) {
          // Se item já existe, apenas aumenta quantidade
          const novaQuantidade = itemExistente.quantidade + 1;
          const novoSubtotal = prato.preco * novaQuantidade;
          await atualizarQuantidadeItem(itemExistente.documentId, novaQuantidade, novoSubtotal);
        } else {
          // Item novo no pedido existente
          await adicionarItemPedido({
            pedidoId,
            pratoId,
            quantidade: 1,
            subtotal: prato.preco
          });
        }
      } else {
        // ✅ Criar novo pedido para este restaurante
        const novoPedido = await criarPedido({
          userId: user.id,
          restauranteId: restauranteId,
          valorEntrega: 0,
          desconto: 0
        });
        pedidoId = novoPedido.documentId;
        
        // Adicionar o primeiro item ao novo pedido
        await adicionarItemPedido({
          pedidoId,
          pratoId,
          quantidade: 1,
          subtotal: prato.preco
        });
      }

      // ✅ Recarregar todos os pedidos ativos
      await carregarCarrinho();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const removerItem = async (itemId: string) => {
    try {
      // ✅ Encontrar o pedido que contém este item
      const pedidoDoItem = pedidos.find(p => 
        p.itens.some(item => item.documentId === itemId)
      );

      if (!pedidoDoItem) {
        throw new Error('Pedido do item não encontrado');
      }

      // Remover o item
      await removerItemPedido(itemId);

      // ✅ VERIFICAR SE O PEDIDO FICOU VAZIO
      // Se o pedido tinha apenas 1 item, apagar o pedido também
      if (pedidoDoItem.itens.length === 1) {
        console.log(`📦 Pedido ${pedidoDoItem.documentId} ficou vazio. Apagando pedido...`);
        await apagarPedido(pedidoDoItem.documentId);
      }

      await carregarCarrinho();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const atualizarQuantidade = async (itemId: string, quantidade: number) => {
    try {
      if (quantidade <= 0) {
        // ✅ Se quantidade for 0 ou negativa, remover item
        // (A lógica de apagar pedido vazio está em removerItem)
        await removerItem(itemId);
      } else {
        // ✅ Buscar o item em todos os pedidos
        const pedido = pedidos.find(p => 
          p.itens.some(item => item.documentId === itemId)
        );
        const item = pedido?.itens.find(i => i.documentId === itemId);
        
        if (item && item.prato.preco) {
          const novoSubtotal = item.prato.preco * quantidade;
          await atualizarQuantidadeItem(itemId, quantidade, novoSubtotal);
        } else {
          throw new Error('Item não encontrado ou preço inválido');
        }
      }
      await carregarCarrinho();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  // ✅ NOVA FUNÇÃO: Apagar pedido inteiro
  const apagarPedidoCompleto = async (pedidoId: string) => {
    try {
      await apagarPedido(pedidoId);
      await carregarCarrinho();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const submeterPedidos = async (pedidoIds: string[]) => {
    try {
      await Promise.all(
        pedidoIds.map(async (id) => {
          const pedido = pedidos.find(p => p.documentId === id);
          if (pedido) {
            // Calcula o total
            const subtotalItens = pedido.itens.reduce(
              (acc, item) => acc + item.subtotal, 
              0
            );
            const total = subtotalItens + pedido.valorEntrega - pedido.desconto;
            await submeterPedido(id, total);
          }
        })
      );
      await carregarCarrinho();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  return (
    <CarrinhoContext.Provider
      value={{
        pedidos,
        loading,
        error,
        adicionarItem,
        removerItem,
        atualizarQuantidade,
        apagarPedidoCompleto,
        submeterPedidos,
        recarregar: carregarCarrinho,
      }}
    >
      {children}
    </CarrinhoContext.Provider>
  );
}

export function useCarrinho() {
  const context = useContext(CarrinhoContext);
  if (!context) {
    throw new Error('useCarrinho deve ser usado dentro de CarrinhoProvider');
  }
  return context;
}