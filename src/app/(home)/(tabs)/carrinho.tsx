import { AppText } from "@/src/components/app-text";
import CardRestauranteStatus from "@/src/components/Carrinho/CardRestauranteStatus";
import CardHistorico from "@/src/components/Carrinho/CardHistorico";
import PopoverConfirmar from "@/src/components/Carrinho/popoverConfirmar";

import { LinearGradient } from "expo-linear-gradient";
import { 
  Accordion, Button, ScrollShadow, Skeleton, Tabs, useThemeColor 
} from "heroui-native";
import { ClockFading, RefreshCw, ShoppingBag, ShoppingCart, Van } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Alert, RefreshControl, ScrollView, View } from "react-native";
import { useCarrinho } from "@/src/contexts/carrinhoContext";
import RestaurantePedidos from "@/src/components/Carrinho/restaurantePedido";
import Fatura from "@/src/components/fatura";
import { usePedidos } from "@/src/helpers/hooks/usePedidos";
import { useRouter } from "expo-router";

export default function Carrinho() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('carrinho');
  const colorForeground = useThemeColor('foreground');
  
  const { pedidos, loading, error, recarregar, submeterPedidos } = useCarrinho();
  const { pedidosAtivos, historico, loading: loadingPedidos, recarregar: recarregarPedidos } = usePedidos();
  
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleItemSelect = (itemId: string, selected: boolean) => {
    if (selected) {
      setSelectedItems(prev => [...prev, itemId]);
    } else {
      setSelectedItems(prev => prev.filter(id => id !== itemId));
    }
  };

  const handleSelectAll = (pedidoId: string, selected: boolean) => {
    const pedido = pedidos.find(p => p.documentId === pedidoId);
    if (!pedido) return;
    
    const itemIds = pedido.itens.map(i => i.documentId);
    if (selected) {
      setSelectedItems(prev => [...new Set([...prev, ...itemIds])]);
    } else {
      setSelectedItems(prev => prev.filter(id => !itemIds.includes(id)));
    }
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([recarregar(), recarregarPedidos()]);
    setRefreshing(false);
  }, [recarregar, recarregarPedidos]);

  const calcularTotalCarrinho = () => {
    // Calcular total baseado nos itens selecionados
    if (selectedItems.length > 0) {
      return pedidos.reduce((total, pedido) => {
        const itensSelecionados = pedido.itens.filter(item => 
          selectedItems.includes(item.documentId)
        );
        const subtotal = itensSelecionados.reduce((acc, item) => acc + (item.subtotal || 0), 0);
        
        // Incluir entrega apenas se houver itens selecionados deste pedido
        const entrega = itensSelecionados.length > 0 ? pedido.valorEntrega : 0;
        const desconto = itensSelecionados.length > 0 ? pedido.desconto : 0;
        
        return total + subtotal + entrega - desconto;
      }, 0);
    }
    
    // Se nenhum item selecionado, calcular total geral
    return pedidos.reduce((total, pedido) => {
      const subtotal = pedido.itens.reduce((acc, item) => acc + (item.subtotal || 0), 0);
      return total + subtotal + pedido.valorEntrega - pedido.desconto;
    }, 0);
  };

  const handleSubmeterPedidos = async () => {
    try {
      setIsSubmitting(true);

      // Determinar quais pedidos submeter
      let pedidosParaSubmeter: string[];

      if (selectedItems.length > 0) {
        // Submeter apenas pedidos com itens selecionados
        pedidosParaSubmeter = pedidos
          .filter(p => p.itens.some(i => selectedItems.includes(i.documentId)))
          .map(p => p.documentId);
      } else {
        // Submeter todos os pedidos
        pedidosParaSubmeter = pedidos.map(p => p.documentId);
      }

      if (pedidosParaSubmeter.length === 0) {
        Alert.alert(
          'Atenção', 
          'Selecione pelo menos um item para continuar.'
        );
        return;
      }

      // Confirmar antes de submeter
      Alert.alert(
        'Confirmar Pedido',
        `Deseja finalizar ${pedidosParaSubmeter.length} ${pedidosParaSubmeter.length === 1 ? 'pedido' : 'pedidos'}?\n\nTotal: ${calcularTotalCarrinho().toFixed(2)} MT`,
        [
          {
            text: 'Cancelar',
            style: 'cancel'
          },
          {
            text: 'Confirmar',
            onPress: async () => {
              try {
                await submeterPedidos(pedidosParaSubmeter);
                
                // Limpar seleção
                setSelectedItems([]);
                
                // Mostrar sucesso
                Alert.alert(
                  'Sucesso! 🎉',
                  'Seu pedido foi enviado com sucesso!\n\nAcompanhe o status na aba "Pedidos".',
                  [
                    {
                      text: 'Ver Pedidos',
                      onPress: () => setActiveTab('pedidos')
                    },
                    {
                      text: 'OK',
                      style: 'cancel'
                    }
                  ]
                );

                // Recarregar dados
                await handleRefresh();
              } catch (error) {
                console.error('Erro ao submeter pedidos:', error);
                Alert.alert(
                  'Erro',
                  'Não foi possível finalizar o pedido. Tente novamente.'
                );
              }
            }
          }
        ]
      );
    } finally {
      setIsSubmitting(false);
    }
  };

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
                  <Accordion variant="surface" className="p-0">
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
                  isDisabled={isSubmitting || pedidos.length === 0}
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
                      <CardRestauranteStatus key={pedido.documentId} pedido={pedido} />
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
                  <View className="gap-2 p-2">
                    {historico.map(pedido => (
                      <CardHistorico key={pedido.documentId} pedido={pedido} />
                    ))}
                  </View>
                )}
              </ScrollView>
            </ScrollShadow>
          </Tabs.Content>
        </Tabs>
      </View>
    </View>
  );
}