import {
  adicionarItemPedido,
  atualizarQuantidadeItem,
  atualizarSelecionadoItem,
  buscarTodosPedidosAtivos,
  criarPedido,
  getUserData,
  removerItemPedido,
  submeterPedido,
  buscarProdutoPorId,
  apagarPedido,
  atualizarSelecionadoPedido,
} from '@/src/config/confStrapi';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { CarrinhoContextType, PedidoProps } from '../components/Props';
import { useAuth } from '../config/AuthContext';
import { showGlobalFeedback } from '@/src/contexts/feedback-context';

const CarrinhoContext = createContext<CarrinhoContextType | undefined>(undefined);

const CART_STATE_KEY = '@cart_state_v1';
const CART_PENDING_UPDATES_KEY = '@cart_pending_updates_v1';
const SYNC_DEBOUNCE_MS = 6000;

type PendingUpdate = { quantidade: number; subtotal: number };

const isTempId = (id: string) => id.startsWith('temp_');
const createTempId = (prefix: 'pedido' | 'item') =>
  `temp_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export function CarrinhoProvider({ children }: { children: React.ReactNode }) {
  const [pedidos, setPedidos] = useState<PedidoProps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isLoggedIn } = useAuth();

  const pedidosRef = useRef<PedidoProps[]>([]);
  const pendingUpdatesRef = useRef<Record<string, PendingUpdate>>({});
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSyncingRef = useRef(false);
  const hasLoadedCacheRef = useRef(false);
  const hasCacheRef = useRef(false);

  useEffect(() => {
    pedidosRef.current = pedidos;
  }, [pedidos]);

  const persistPedidos = useCallback(async (next: PedidoProps[]) => {
    try {
      await AsyncStorage.setItem(CART_STATE_KEY, JSON.stringify(next));
    } catch (err) {
      console.warn('Falha ao persistir carrinho.', err);
    }
  }, []);

  const persistPendingUpdates = useCallback(
    async (updates: Record<string, PendingUpdate>) => {
      try {
        await AsyncStorage.setItem(
          CART_PENDING_UPDATES_KEY,
          JSON.stringify(updates)
        );
      } catch (err) {
        console.warn('Falha ao persistir fila do carrinho.', err);
      }
    },
    []
  );

  const setPedidosOptimistic = useCallback(
    (updater: (prev: PedidoProps[]) => PedidoProps[]) => {
      setPedidos((prev) => {
        const next = updater(prev);
        void persistPedidos(next);
        return next;
      });
    },
    [persistPedidos]
  );

  const carregarCarrinho = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = options?.silent ?? false;
      try {
        if (!silent) setLoading(true);
        setError(null);
        const user = await getUserData();
        if (user?.id) {
          const pedidosAtivos = await buscarTodosPedidosAtivos(user.id);
          setPedidos(pedidosAtivos);
          void persistPedidos(pedidosAtivos);
        } else {
          setPedidos([]);
          void persistPedidos([]);
        }
      } catch (err: any) {
        setError(err.message || 'Erro ao carregar carrinho');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [persistPedidos]
  );

  const syncPendingUpdates = useCallback(async () => {
    const updates = { ...pendingUpdatesRef.current };
    const entries = Object.entries(updates);
    if (entries.length === 0) return;

    for (const [itemId, payload] of entries) {
      if (isTempId(itemId)) {
        continue;
      }
      try {
        await atualizarQuantidadeItem(
          itemId,
          payload.quantidade,
          payload.subtotal
        );
        delete updates[itemId];
      } catch (err) {
        console.error('Erro ao sincronizar item do carrinho:', err);
        showGlobalFeedback({
          variant: 'danger',
          label: 'Erro',
          description: 'Não foi possível sincronizar o carrinho.',
        });
      }
    }

    pendingUpdatesRef.current = updates;
    void persistPendingUpdates(updates);
  }, [persistPendingUpdates]);

  const runSync = useCallback(async () => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    try {
      await syncPendingUpdates();
      await carregarCarrinho({ silent: true });
    } finally {
      isSyncingRef.current = false;
    }
  }, [carregarCarrinho, syncPendingUpdates]);

  const scheduleSync = useCallback(() => {
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = setTimeout(() => {
      void runSync();
    }, SYNC_DEBOUNCE_MS);
  }, [runSync]);

  const queueUpdate = useCallback(
    (itemId: string, quantidade: number, subtotal: number) => {
      const next = {
        ...pendingUpdatesRef.current,
        [itemId]: { quantidade, subtotal },
      };
      pendingUpdatesRef.current = next;
      void persistPendingUpdates(next);
      scheduleSync();
    },
    [persistPendingUpdates, scheduleSync]
  );

  const migratePendingUpdate = useCallback(
    (tempItemId: string, realItemId: string) => {
      const pending = pendingUpdatesRef.current;
      if (pending[tempItemId]) {
        pending[realItemId] = pending[tempItemId];
        delete pending[tempItemId];
        pendingUpdatesRef.current = { ...pending };
        void persistPendingUpdates(pendingUpdatesRef.current);
      }
    },
    [persistPendingUpdates]
  );

  const replaceItemId = useCallback(
    (tempItemId: string, realItemId: string) => {
      setPedidosOptimistic((prev) =>
        prev.map((pedido) => {
          const itens = pedido.itens.map((item) =>
            item.documentId === tempItemId
              ? { ...item, documentId: realItemId }
              : item
          );
          return { ...pedido, itens };
        })
      );
      migratePendingUpdate(tempItemId, realItemId);
    },
    [migratePendingUpdate, setPedidosOptimistic]
  );

  const replacePedidoId = useCallback(
    (tempPedidoId: string, realPedidoId: string) => {
      setPedidosOptimistic((prev) =>
        prev.map((pedido) =>
          pedido.documentId === tempPedidoId
            ? { ...pedido, documentId: realPedidoId }
            : pedido
        )
      );
    },
    [setPedidosOptimistic]
  );

  const createItemOnServer = useCallback(
    async (pedidoId: string, pratoId: string, preco: number, tempItemId: string) => {
      try {
        const itemCriado = await adicionarItemPedido({
          pedidoId,
          pratoId,
          quantidade: 1,
          subtotal: preco,
        });
        if (itemCriado?.documentId) {
          replaceItemId(tempItemId, itemCriado.documentId);
          scheduleSync();
        }
      } catch (err) {
        console.error('Erro ao criar item no servidor:', err);
        showGlobalFeedback({
          variant: 'danger',
          label: 'Erro',
          description: 'Não foi possível adicionar o item. Tente novamente.',
        });
        void carregarCarrinho({ silent: true });
      }
    },
    [carregarCarrinho, replaceItemId, scheduleSync]
  );

  const createPedidoAndItem = useCallback(
    async (
      userId: string,
      restauranteId: string,
      pratoId: string,
      preco: number,
      tempPedidoId: string,
      tempItemId: string
    ) => {
      try {
        const novoPedido = await criarPedido({
          userId,
          restauranteId,
          valorEntrega: 0,
          desconto: 0,
        });

        const pedidoId = novoPedido.documentId;
        replacePedidoId(tempPedidoId, pedidoId);

        const itemCriado = await adicionarItemPedido({
          pedidoId,
          pratoId,
          quantidade: 1,
          subtotal: preco,
        });

        if (itemCriado?.documentId) {
          replaceItemId(tempItemId, itemCriado.documentId);
          scheduleSync();
        }
      } catch (err) {
        console.error('Erro ao criar pedido no servidor:', err);
        showGlobalFeedback({
          variant: 'danger',
          label: 'Erro',
          description: 'Não foi possível adicionar o item. Tente novamente.',
        });
        setPedidosOptimistic((prev) =>
          prev.filter((pedido) => pedido.documentId !== tempPedidoId)
        );
      }
    },
    [replacePedidoId, replaceItemId, scheduleSync, setPedidosOptimistic]
  );

  const adicionarItem = useCallback(
    async (
      pratoId: string,
      restauranteId: string,
      pratoSnapshot?: { nome?: string; preco?: number; imagem?: any }
    ) => {
      try {
        const user = await getUserData();
        if (!user?.id) throw new Error('Usuário não autenticado');

        let preco = pratoSnapshot?.preco;
        let nome = pratoSnapshot?.nome;
        let imagem = pratoSnapshot?.imagem;

        if (preco === undefined || preco === null) {
          const prato = await buscarProdutoPorId(pratoId);
          if (!prato || prato.preco === undefined || prato.preco === null) {
            throw new Error('Prato não encontrado ou sem preço');
          }
          preco = prato.preco;
          nome = prato.nome;
          imagem = prato.imagem;
        }

        let action:
          | {
              type: 'update';
              itemId: string;
              quantidade: number;
              subtotal: number;
            }
          | { type: 'create-item'; pedidoId: string; tempItemId: string }
          | { type: 'create-pedido'; tempPedidoId: string; tempItemId: string }
          | null = null;

        setPedidosOptimistic((prev) => {
          const next = [...prev];
          const pedidoIndex = next.findIndex(
            (p) => p.restaurante?.documentId === restauranteId && !p.submetido
          );

          if (pedidoIndex >= 0) {
            const pedido = { ...next[pedidoIndex] };
            const itens = [...pedido.itens];
            const itemIndex = itens.findIndex(
              (item) => item.prato.documentId === pratoId
            );

            if (itemIndex >= 0) {
              const item = { ...itens[itemIndex] };
              const novaQuantidade = item.quantidade + 1;
              const novoSubtotal = (preco as number) * novaQuantidade;

              itens[itemIndex] = {
                ...item,
                quantidade: novaQuantidade,
                subtotal: novoSubtotal,
              };
              pedido.itens = itens;
              next[pedidoIndex] = pedido;

              action = {
                type: 'update',
                itemId: item.documentId,
                quantidade: novaQuantidade,
                subtotal: novoSubtotal,
              };
            } else {
              const tempItemId = createTempId('item');
              itens.push({
                documentId: tempItemId,
                prato: {
                  documentId: pratoId,
                  nome,
                  preco,
                  imagem,
                },
                quantidade: 1,
                estado: 'pendente',
                subtotal: preco as number,
                selecionado: true,
              });
              pedido.itens = itens;
              next[pedidoIndex] = pedido;

              action = { type: 'create-item', pedidoId: pedido.documentId, tempItemId };
            }
          } else {
            const tempPedidoId = createTempId('pedido');
            const tempItemId = createTempId('item');

            next.push({
              documentId: tempPedidoId,
              restaurante: {
                documentId: restauranteId,
                nome: undefined,
                slogan: undefined,
                localizacao: undefined,
                rating: 0,
                logotipo: null,
              },
              itens: [
                {
                  documentId: tempItemId,
                  prato: {
                    documentId: pratoId,
                    nome,
                    preco,
                    imagem,
                  },
                  quantidade: 1,
                  estado: 'pendente',
                  subtotal: preco as number,
                  selecionado: true,
                },
              ],
              estado: 'pendente',
              total: 0,
              submetido: false,
              selecionado: true,
              valorEntrega: 0,
              desconto: 0,
            });

            action = { type: 'create-pedido', tempPedidoId, tempItemId };
          }

          return next;
        });

        if (!action) return;

        if (action.type === 'update') {
          queueUpdate(action.itemId, action.quantidade, action.subtotal);
          return;
        }

        if (action.type === 'create-item') {
          void createItemOnServer(
            action.pedidoId,
            pratoId,
            preco as number,
            action.tempItemId
          );
          return;
        }

        if (action.type === 'create-pedido') {
          void createPedidoAndItem(
            user.id,
            restauranteId,
            pratoId,
            preco as number,
            action.tempPedidoId,
            action.tempItemId
          );
        }
      } catch (err: any) {
        setError(err.message);
        showGlobalFeedback({
          variant: 'danger',
          label: 'Erro',
          description: err.message || 'Não foi possível adicionar o item.',
        });
        throw err;
      }
    },
    [createItemOnServer, createPedidoAndItem, queueUpdate, setPedidosOptimistic]
  );

  const removerItem = useCallback(
    async (itemId: string) => {
      try {
        let pedidoId: string | null = null;
        let shouldDeletePedido = false;

        setPedidosOptimistic((prev) => {
          const next: PedidoProps[] = [];

          prev.forEach((pedido) => {
            const hasItem = pedido.itens.some(
              (item) => item.documentId === itemId
            );
            if (!hasItem) {
              next.push(pedido);
              return;
            }

            pedidoId = pedido.documentId;
            const itensFiltrados = pedido.itens.filter(
              (item) => item.documentId !== itemId
            );

            if (itensFiltrados.length === 0) {
              shouldDeletePedido = true;
              return;
            }

            next.push({ ...pedido, itens: itensFiltrados });
          });

          return next;
        });

        if (isTempId(itemId)) {
          return;
        }

        void removerItemPedido(itemId).catch((err) => {
          console.error('Erro ao remover item:', err);
          showGlobalFeedback({
            variant: 'danger',
            label: 'Erro',
            description: 'Não foi possível remover o item.',
          });
          void carregarCarrinho({ silent: true });
        });

        if (shouldDeletePedido && pedidoId && !isTempId(pedidoId)) {
          void apagarPedido(pedidoId).catch((err) => {
            console.error('Erro ao apagar pedido vazio:', err);
          });
        }
      } catch (err: any) {
        setError(err.message);
        throw err;
      }
    },
    [carregarCarrinho, setPedidosOptimistic]
  );

  const atualizarQuantidade = useCallback(
    async (itemId: string, quantidade: number) => {
      try {
        if (quantidade <= 0) {
          await removerItem(itemId);
          return;
        }

        let novoSubtotal = 0;

        setPedidosOptimistic((prev) =>
          prev.map((pedido) => {
            const itens = pedido.itens.map((item) => {
              if (item.documentId !== itemId) return item;
              const preco = item.prato.preco ?? 0;
              novoSubtotal = preco * quantidade;
              return { ...item, quantidade, subtotal: novoSubtotal };
            });
            return { ...pedido, itens };
          })
        );

        queueUpdate(itemId, quantidade, novoSubtotal);
      } catch (err: any) {
        setError(err.message);
        throw err;
      }
    },
    [queueUpdate, removerItem, setPedidosOptimistic]
  );

  const atualizarSelecaoItem = useCallback(
    async (itemId: string, selecionado: boolean) => {
      try {
        setPedidosOptimistic((prev) =>
          prev.map((pedido) => ({
            ...pedido,
            itens: pedido.itens.map((item) =>
              item.documentId === itemId ? { ...item, selecionado } : item
            ),
          }))
        );

        if (isTempId(itemId)) return;

        void atualizarSelecionadoItem(itemId, selecionado).catch((err) => {
          console.error('Erro ao atualizar seleção do item:', err);
          showGlobalFeedback({
            variant: 'danger',
            label: 'Erro',
            description: 'Não foi possível atualizar a seleção.',
          });
          void carregarCarrinho({ silent: true });
        });
      } catch (err: any) {
        setError(err.message);
        throw err;
      }
    },
    [carregarCarrinho, setPedidosOptimistic]
  );

  const atualizarSelecaoPedido = useCallback(
    async (pedidoId: string, selecionado: boolean) => {
      try {
        setPedidosOptimistic((prev) =>
          prev.map((pedido) =>
            pedido.documentId === pedidoId
              ? { ...pedido, selecionado }
              : pedido
          )
        );

        if (isTempId(pedidoId)) return;

        void atualizarSelecionadoPedido(pedidoId, selecionado).catch((err) => {
          console.error('Erro ao atualizar seleção do pedido:', err);
          showGlobalFeedback({
            variant: 'danger',
            label: 'Erro',
            description: 'Não foi possível atualizar a seleção do pedido.',
          });
          void carregarCarrinho({ silent: true });
        });
      } catch (err: any) {
        setError(err.message);
        throw err;
      }
    },
    [carregarCarrinho, setPedidosOptimistic]
  );

  const apagarPedidoCompleto = useCallback(
    async (pedidoId: string) => {
      try {
        setPedidosOptimistic((prev) =>
          prev.filter((pedido) => pedido.documentId !== pedidoId)
        );

        showGlobalFeedback({
          variant: 'info',
          label: 'Carrinho cancelado',
          description: 'Seu carrinho foi cancelado.',
        });

        if (isTempId(pedidoId)) return;

        void apagarPedido(pedidoId).catch((err) => {
          console.error('Erro ao apagar pedido:', err);
          showGlobalFeedback({
            variant: 'danger',
            label: 'Erro',
            description: 'Não foi possível apagar o pedido.',
          });
          void carregarCarrinho({ silent: true });
        });
      } catch (err: any) {
        setError(err.message);
        throw err;
      }
    },
    [carregarCarrinho, setPedidosOptimistic]
  );

  const submeterPedidos = useCallback(
    async (pedidoIds: string[]) => {
      try {
        await Promise.all(
          pedidoIds.map(async (id) => {
            const pedido = pedidosRef.current.find((p) => p.documentId === id);
            if (pedido) {
              const subtotalItens = pedido.itens.reduce(
                (acc, item) => acc + item.subtotal,
                0
              );
              const total = subtotalItens + pedido.valorEntrega - pedido.desconto;
              await submeterPedido(id, total);
            }
          })
        );
        await carregarCarrinho({ silent: true });
      } catch (err: any) {
        setError(err.message);
        throw err;
      }
    },
    [carregarCarrinho]
  );

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(CART_STATE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setPedidos(parsed);
          hasCacheRef.current = true;
        }

        const pending = await AsyncStorage.getItem(CART_PENDING_UPDATES_KEY);
        if (pending) {
          pendingUpdatesRef.current = JSON.parse(pending);
        }
      } catch (err) {
        console.warn('Falha ao carregar cache do carrinho.', err);
      } finally {
        hasLoadedCacheRef.current = true;
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hasLoadedCacheRef.current) return;

    if (isLoggedIn) {
      void carregarCarrinho({ silent: hasCacheRef.current });
    } else {
      setPedidos([]);
      setLoading(false);
      pendingUpdatesRef.current = {};
      void AsyncStorage.removeItem(CART_PENDING_UPDATES_KEY);
      void AsyncStorage.removeItem(CART_STATE_KEY);
    }
  }, [carregarCarrinho, isLoggedIn]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && isLoggedIn) {
        void runSync();
      }
    });

    return () => subscription.remove();
  }, [isLoggedIn, runSync]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const SYNC_POLL_INTERVAL_MS = 10000;
    const interval = setInterval(() => {
      void runSync();
    }, SYNC_POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [isLoggedIn, runSync]);

  return (
    <CarrinhoContext.Provider
      value={{
        pedidos,
        loading,
        error,
        adicionarItem,
        removerItem,
        atualizarQuantidade,
        atualizarSelecaoItem,
        atualizarSelecaoPedido,
        apagarPedidoCompleto,
        submeterPedidos,
        recarregar: (silent = false) => carregarCarrinho({ silent }),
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
