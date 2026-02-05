import { Accordion, Avatar, Button, Checkbox, Divider, useThemeColor } from "heroui-native";
import { Trash } from "lucide-react-native";
import { useState, useMemo } from "react";
import { View } from "react-native";
import { AppText } from "../app-text";
import { PedidoProps } from "../Props";
import { useCarrinho } from "@/src/contexts/carrinhoContext";
import CardPedido from "./cardPedido";
import { FaturaRestaurante } from "./restauranteFatura";
import { apagarPedido } from "@/src/config/confStrapi";

interface RestaurantePedidosProps {
  pedido: PedidoProps;
  selectedItems: string[];
  onItemSelect: (itemId: string, selected: boolean) => void;
  onSelectAll: (pedidoId: string, selected: boolean) => void;
}

export default function RestaurantePedidos({ 
  pedido,
  selectedItems,
  onItemSelect,
  onSelectAll 
}: RestaurantePedidosProps) {
  const colorDanger = useThemeColor('danger');
  const { removerItem } = useCarrinho();
  const [isDeleting, setIsDeleting] = useState(false);

  const allItemsSelected = useMemo(() => {
    return pedido.itens.every(item => selectedItems.includes(item.documentId));
  }, [pedido.itens, selectedItems]);

  const handleDeleteAll = async () => {
    setIsDeleting(true);
    try {
      await apagarPedido(pedido.documentId)
      await Promise.all(pedido.itens.map(item => removerItem(item.documentId)));
    } finally {
      setIsDeleting(false);
    }
  };

  const imagemSource = pedido.restaurante?.logotipo 
    ? { uri: pedido.restaurante.logotipo } 
    : require('@/assets/images/restaurante1.png');

  return (
    <Accordion.Item value={pedido.documentId} className="p-0">
      {({ isExpanded }) => (
        <>
          <Accordion.Trigger>
            {!isExpanded && (
              <Checkbox 
                isSelected={allItemsSelected} 
                onSelectedChange={(selected) => onSelectAll(pedido.documentId, selected)}
              >
                <Checkbox.Indicator />
              </Checkbox>
            )}
            <View className="flex flex-row items-center gap-2 flex-1">
              <Avatar alt="restaurante" size="sm" variant="soft" color="default">
                <Avatar.Image source={imagemSource} />
                <Avatar.Fallback>
                  {pedido.restaurante?.nome?.charAt(0) || 'R'}
                </Avatar.Fallback>
              </Avatar>
              <AppText className="font-titulo text-foreground text-lg">
                {pedido.restaurante?.nome || 'Restaurante'}
              </AppText>
            </View>
            <View className="flex flex-row gap-2 items-center">
              <AppText className="text-normal text-foreground">
                {pedido.itens.length} {pedido.itens.length === 1 ? 'item' : 'itens'}
              </AppText>
              {!isExpanded && (
                <Button 
                  variant="danger-soft" 
                  className="bg-danger-soft" 
                  size="sm"
                  onPress={handleDeleteAll}
                  isDisabled={isDeleting}
                >
                  <Trash color={colorDanger} />
                </Button>
              )}
              <Accordion.Indicator />
            </View>
          </Accordion.Trigger>
          
          <Accordion.Content>
            {pedido.itens.map((item, index) => (
              <View key={item.documentId}>
                <Divider />
                <CardPedido
                  item={item}
                  isSelected={selectedItems.includes(item.documentId)}
                  onSelectChange={(selected) => onItemSelect(item.documentId, selected)}
                />
              </View>
            ))}
            <Divider />
            <FaturaRestaurante pedido={pedido} />
          </Accordion.Content>
        </>
      )}
    </Accordion.Item>
  );
}
