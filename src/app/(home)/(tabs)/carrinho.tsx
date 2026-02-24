import { AppText } from "@/src/components/app-text";
import CardRestauranteStatus from "@/src/components/Carrinho/CardRestauranteStatus";
import CardHistorico from "@/src/components/Carrinho/CardHistorico";

import { LinearGradient } from "expo-linear-gradient";
import { formatDistanceToNow } from "date-fns";
import { pt } from "date-fns/locale";
import { 
  Accordion, Button, ScrollShadow, Skeleton, Tabs, useThemeColor 
} from "heroui-native";
import { ClockFading, ShoppingBag, ShoppingCart, Van } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useCarrinho } from "@/src/contexts/carrinhoContext";
import RestaurantePedidos from "@/src/components/Carrinho/restaurantePedido";
import Fatura from "@/src/components/fatura";
import { PedidoProps } from "@/src/components/Props";
import { usePedidos } from "@/src/helpers/hooks/usePedidos";
import { useFeedback } from "@/src/contexts/feedback-context";
import { useDialog } from "@/src/contexts/dialog-context";
import { imprimirRecibo } from "@/src/helpers/utils/recibo";
import { apagarPedido } from "@/src/config/confStrapi";

export default function Carrinho() {
  const [activeTab, setActiveTab] = useState('carrinho');
  const colorForeground = useThemeColor('foreground');
  
  const { pedidos, loading, recarregar, submeterPedidos, atualizarSelecaoItem, atualizarSelecaoPedido } = useCarrinho();
  const { pedidosAtivos, historico, loading: loadingPedidos, recarregar: recarregarPedidos } = usePedidos();
  
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pedidosAccordionAbertos, setPedidosAccordionAbertos] = useState<string[]>([]);
  const [historicoAccordionAbertos, setHistoricoAccordionAbertos] = useState<string[]>([]);
  const { warning, danger, success } = useFeedback();
  const dialog = useDialog();

  const historicoAgrupado = useMemo(() => {
    const pedidosOrdenados = [...historico].sort((a, b) => {
      const tsA = new Date(a.updatedAt ?? a.createdAt ?? 0).getTime();
      const tsB = new Date(b.updatedAt ?? b.createdAt ?? 0).getTime();
      return tsB - tsA;
    });

    const gruposMap = new Map<string, { label: string; pedidos: typeof historico }>();

    pedidosOrdenados.forEach((pedido) => {
      const referenciaTempo = pedido.updatedAt ?? pedido.createdAt;
      const label = referenciaTempo
        ? formatDistanceToNow(new Date(referenciaTempo), { locale: pt, addSuffix: true })
        : 'sem data';

      const grupoAtual = gruposMap.get(label);
      if (grupoAtual) {
        grupoAtual.pedidos.push(pedido);
        return;
      }

      gruposMap.set(label, {
        label,
        pedidos: [pedido],
      });
    });

    return Array.from(gruposMap.values());
  }, [historico]);

  const historicoAccordionValores = useMemo(
    () => historicoAgrupado.map((grupo) => `hist-${grupo.label}`),
    [historicoAgrupado]
  );

  useEffect(() => {
    const pedidosValidos = new Set(pedidos.map((pedido) => pedido.documentId));
    setPedidosAccordionAbertos((prev) => {
      const filtrados = prev.filter((value) => pedidosValidos.has(value));
      if (filtrados.length > 0) return filtrados;
      if (pedidos.length > 0) return [pedidos[0].documentId];
      return [];
    });
  }, [pedidos]);

  useEffect(() => {
    const valoresValidos = new Set(historicoAccordionValores);
    setHistoricoAccordionAbertos((prev) => {
      const filtrados = prev.filter((value) => valoresValidos.has(value));
      if (filtrados.length > 0) return filtrados;
      if (historicoAccordionValores.length > 0) return [historicoAccordionValores[0]];
      return [];
    });
  }, [historicoAccordionValores]);

  useEffect(() => {
    const selecionados = pedidos
      .flatMap(p => p.itens.filter(i => i.selecionado ?? true).map(i => i.documentId));
    setSelectedItems(selecionados);
  }, [pedidos]);

  const handleItemSelect = async (itemId: string, selected: boolean) => {
    const pedido = pedidos.find(p => p.itens.some(i => i.documentId === itemId));
    const nextSelected = selected
      ? Array.from(new Set([...selectedItems, itemId]))
      : selectedItems.filter(id => id !== itemId);

    setSelectedItems(nextSelected);

    try {
      await atualizarSelecaoItem(itemId, selected);
      if (pedido) {
        const allSelected = pedido.itens.every(item => nextSelected.includes(item.documentId));
        await atualizarSelecaoPedido(pedido.documentId, allSelected);
      }
    } catch (error) {
      console.error('Erro ao atualizar seleção:', error);
      danger({
        label: 'Erro',
        description: 'Não foi possível atualizar a seleção.',
      });
    }
  };

  const handleSelectAll = async (pedidoId: string, selected: boolean) => {
    const pedido = pedidos.find(p => p.documentId === pedidoId);
    if (!pedido) return;

    const itemIds = pedido.itens.map(i => i.documentId);
    const nextSelected = selected
      ? Array.from(new Set([...selectedItems, ...itemIds]))
      : selectedItems.filter(id => !itemIds.includes(id));

    setSelectedItems(nextSelected);

    try {
      await atualizarSelecaoPedido(pedidoId, selected);
      await Promise.all(itemIds.map(id => atualizarSelecaoItem(id, selected)));
    } catch (error) {
      console.error('Erro ao atualizar seleção do pedido:', error);
      danger({
        label: 'Erro',
        description: 'Não foi possível atualizar a seleção do pedido.',
      });
    }
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([recarregar(true), recarregarPedidos(true)]);
    setRefreshing(false);
  }, [recarregar, recarregarPedidos]);

  const calcularTotalCarrinho = () => {
    if (selectedItems.length === 0) {
      return 0;
    }

    return pedidos.reduce((total, pedido) => {
      const itensSelecionados = pedido.itens.filter(item =>
        selectedItems.includes(item.documentId)
      );
      const subtotal = itensSelecionados.reduce((acc, item) => acc + (item.subtotal || 0), 0);
      const entrega = itensSelecionados.length > 0 ? pedido.valorEntrega : 0;
      const desconto = itensSelecionados.length > 0 ? pedido.desconto : 0;
      return total + subtotal + entrega - desconto;
    }, 0);
  };

  const handleSubmeterPedidos = async () => {
    if (selectedItems.length === 0) {
      warning({
        label: 'Atenção',
        description: 'Selecione pelo menos um item para continuar.',
      });
      return;
    }

    const pedidosParaSubmeter = pedidos
      .filter(p => p.itens.some(i => selectedItems.includes(i.documentId)))
      .map(p => p.documentId);

    if (pedidosParaSubmeter.length === 0) {
      warning({
        label: 'Atenção',
        description: 'Selecione pelo menos um item para continuar.',
      });
      return;
    }

    const total = calcularTotalCarrinho().toFixed(2);
    const pedidosSnapshot = pedidos;
    const selectedSnapshot = [...selectedItems];

    dialog.show({
      title: 'Confirmar Pedido',
      description: `Deseja finalizar ${pedidosParaSubmeter.length} ${pedidosParaSubmeter.length === 1 ? 'pedido' : 'pedidos'}?\n\nTotal: ${total} MT`,
      variant: 'info',
      actions: [
        { label: 'Cancelar', variant: 'tertiary' },
        {
          label: 'Confirmar',
          variant: 'primary',
          onPress: async () => {
            try {
              setIsSubmitting(true);
              await submeterPedidos(pedidosParaSubmeter);

              const printResult = await imprimirRecibo({
                pedidos: pedidosSnapshot,
                selectedItems: selectedSnapshot,
                isPaid: true,
              });

              setSelectedItems([]);
              await handleRefresh();

              dialog.show({
                title: 'Sucesso!',
                description: printResult.ok
                  ? 'Seu pedido foi enviado e o recibo pago foi impresso.'
                  : 'Seu pedido foi enviado com sucesso.',
                variant: 'success',
                actions: [
                  { label: 'OK', variant: 'primary' },
                ],
              });

              if (!printResult.ok) {
                warning({
                  label: 'Atenção',
                  description: printResult.reason === 'empty'
                    ? 'Não há itens para imprimir.'
                    : 'Não foi possível imprimir o recibo automaticamente.',
                });
              }
            } catch (error) {
              console.error('Erro ao submeter pedidos:', error);
              danger({
                label: 'Erro',
                description: 'Não foi possível finalizar o pedido. Tente novamente.',
              });
            } finally {
              setIsSubmitting(false);
            }
          },
        },
      ],
    });
  };

  const handleApagarHistorico = useCallback((pedido: PedidoProps) => {
    if (!pedido.documentId) {
      warning({
        label: 'Atenção',
        description: 'Pedido histórico inválido.',
      });
      return;
    }

    dialog.show({
      title: 'Apagar histórico',
      description: 'Deseja apagar este pedido do histórico?',
      variant: 'warning',
      actions: [
        { label: 'Cancelar', variant: 'tertiary' },
        {
          label: 'Apagar',
          variant: 'danger',
          onPress: async () => {
            try {
              await apagarPedido(pedido.documentId);
              success({
                label: 'Sucesso',
                description: 'Pedido removido do histórico.',
              });
              await recarregarPedidos(true);
            } catch (error) {
              console.error('Erro ao apagar pedido do histórico:', error);
              danger({
                label: 'Erro',
                description: 'Não foi possível apagar o pedido do histórico.',
              });
            }
          },
        },
      ],
    });
  }, [danger, dialog, recarregarPedidos, success, warning]);

  return (
    <View className="bg-background flex-1 pt-10">
      <View className="flex-1">
        <Tabs
          variant='pill'
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex-1 flex p-2"
        >
          <Tabs.List>
            <Tabs.ScrollView>
              <Tabs.Indicator />
              <Tabs.Trigger value="carrinho">
                <ShoppingCart size={18} color={colorForeground} />
                <Tabs.Label className="font-semibold">
                  Carrinho {pedidos.length > 0 && `(${pedidos.length})`}
                </Tabs.Label>
              </Tabs.Trigger>
              <Tabs.Trigger value="pedidos">
                <Van size={18} color={colorForeground} />
                <Tabs.Label className="font-semibold">
                  Pedidos {pedidosAtivos.length > 0 && `(${pedidosAtivos.length})`}
                </Tabs.Label>
              </Tabs.Trigger>
              <Tabs.Trigger value="historico">
                <ClockFading size={18} color={colorForeground} />
                <Tabs.Label className="font-semibold">Histórico</Tabs.Label>
              </Tabs.Trigger>
            </Tabs.ScrollView>
          </Tabs.List>

          {/* TAB CARRINHO */}
          <Tabs.Content value="carrinho" className="flex-1 flex gap-3 pb-20">
            <ScrollShadow className="flex flex-1" LinearGradientComponent={LinearGradient}>
              <ScrollView 
                className="p-1"
                refreshControl={
                  <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
                }
              >
                {loading ? (
                  <View className="gap-2 p-2">
                    <Skeleton variant="pulse" className="h-24 rounded-xl" isLoading />
                    <Skeleton variant="pulse" className="h-24 rounded-xl" isLoading />
                  </View>
                ) : pedidos.length === 0 ? (
                  <View className="flex items-center justify-center p-10">
                    <ShoppingCart size={48} color={colorForeground} />
                    <AppText className="text-foreground mt-4 text-center font-semibold text-lg">
                      Seu carrinho está vazio
                    </AppText>
                    <AppText className="text-gray-500 mt-2 text-center text-sm">
                      Adicione deliciosos pratos dos seus restaurantes favoritos
                    </AppText>
                  </View>
                ) : (
                  <Accordion
                    variant="surface"
                    className="p-0"
                    selectionMode="multiple"
                    value={pedidosAccordionAbertos}
                    onValueChange={(values) => setPedidosAccordionAbertos(values)}
                  >
                    {pedidos.map(pedido => (
                      <RestaurantePedidos
                        key={pedido.documentId}
                        pedido={pedido}
                        selectedItems={selectedItems}
                        onItemSelect={handleItemSelect}
                        onSelectAll={handleSelectAll}
                      />
                    ))}
                  </Accordion>
                )}
              </ScrollView>
            </ScrollShadow>

            {/* Footer com Fatura e Botão Pagar */}
            {pedidos.length > 0 && (
              <View className="px-2 flex gap-2">
                <Fatura selectedItems={selectedItems} />
                
                <Button 
                  size="lg"
                  onPress={handleSubmeterPedidos}
                  isDisabled={isSubmitting || pedidos.length === 0 || selectedItems.length === 0}
                  className="w-full"
                >
                  <ShoppingBag size={20} color="#fff" />
                  <Button.Label className="font-semibold text-[16px]">
                    {isSubmitting ? 'Processando...' : `Pagar (${calcularTotalCarrinho().toFixed(2)} MT)`}
                  </Button.Label>
                </Button>
              </View>
            )}
          </Tabs.Content>

          {/* TAB PEDIDOS ATIVOS */}
          <Tabs.Content value="pedidos" className="flex-1 pb-10">
            <ScrollShadow LinearGradientComponent={LinearGradient}>
              <ScrollView
                refreshControl={
                  <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
                }
              >
                {loadingPedidos ? (
                  <View className="gap-2 p-2">
                    <Skeleton variant="pulse" className="h-32 rounded-xl" isLoading />
                    <Skeleton variant="pulse" className="h-32 rounded-xl" isLoading />
                  </View>
                ) : pedidosAtivos.length === 0 ? (
                  <View className="flex items-center justify-center p-10">
                    <Van size={48} color={colorForeground} />
                    <AppText className="text-foreground mt-4 text-center font-semibold text-lg">
                      Nenhum pedido ativo
                    </AppText>
                    <AppText className="text-gray-500 mt-2 text-center text-sm">
                      Seus pedidos aparecerão aqui após a confirmação
                    </AppText>
                  </View>
                ) : (
                  <View className="gap-2 p-2">
                    {pedidosAtivos.map(pedido => (
                      <CardRestauranteStatus
                        key={pedido.documentId}
                        pedido={pedido}
                        onPedidoAtualizado={handleRefresh}
                      />
                    ))}
                  </View>
                )}
              </ScrollView>
            </ScrollShadow>
          </Tabs.Content>

          {/* TAB HISTÓRICO */}
          <Tabs.Content value="historico" className="flex flex-1 pb-10">
            <ScrollShadow LinearGradientComponent={LinearGradient}>
              <ScrollView
                refreshControl={
                  <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
                }
              >
                {loadingPedidos ? (
                  <View className="gap-2 p-2">
                    <Skeleton variant="pulse" className="h-24 rounded-xl" isLoading />
                    <Skeleton variant="pulse" className="h-24 rounded-xl" isLoading />
                  </View>
                ) : historico.length === 0 ? (
                  <View className="flex items-center justify-center p-10">
                    <ClockFading size={48} color={colorForeground} />
                    <AppText className="text-foreground mt-4 text-center font-semibold text-lg">
                      Nenhum pedido no histórico
                    </AppText>
                    <AppText className="text-gray-500 mt-2 text-center text-sm">
                      Seus pedidos finalizados aparecerão aqui
                    </AppText>
                  </View>
                ) : (
                  <Accordion
                    variant="surface"
                    className="p-2"
                    selectionMode="multiple"
                    value={historicoAccordionAbertos}
                    onValueChange={(values) => setHistoricoAccordionAbertos(values)}
                  >
                    {historicoAgrupado.map((grupo) => (
                      <Accordion.Item key={grupo.label} value={`hist-${grupo.label}`}>
                        <Accordion.Trigger>
                          <AppText className="text-foreground font-semibold">
                            {`${grupo.label}: ${grupo.pedidos.length} ${grupo.pedidos.length === 1 ? 'pedido' : 'pedidos'}`}
                          </AppText>
                          <Accordion.Indicator />
                        </Accordion.Trigger>
                        <Accordion.Content>
                          <View className="gap-2">
                            {grupo.pedidos.map((pedido) => (
                              <CardHistorico
                                key={pedido.documentId}
                                pedido={pedido}
                                onApagar={handleApagarHistorico}
                              />
                            ))}
                          </View>
                        </Accordion.Content>
                      </Accordion.Item>
                    ))}
                  </Accordion>
                )}
              </ScrollView>
            </ScrollShadow>
          </Tabs.Content>
        </Tabs>
      </View>
    </View>
  );
}

