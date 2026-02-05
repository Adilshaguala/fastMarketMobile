import { Button, Card, PressableFeedback, Skeleton, useThemeColor } from "heroui-native";
import { Clock, Plus } from "lucide-react-native";
import { useState } from "react";
import { Image, View } from "react-native";
import { AppText } from "../app-text";

import { useCarrinho } from "@/src/contexts/carrinhoContext";
import { formatDistanceToNow } from "date-fns";
import { pt } from "date-fns/locale";
import { PedidoProps } from "../Props";

interface CardHistoricoProps {
  pedido: PedidoProps;
  onReordenar?: (pedido: PedidoProps) => void;
}

export default function CardHistorico({ pedido, onReordenar }: CardHistoricoProps) {
  const [isLoading, setIsLoading] = useState(false);
  const colorForeground = useThemeColor('foreground');
  const colorAccent = useThemeColor('accent');
  const { adicionarItem } = useCarrinho();

  const primeiroItem = pedido.itens[0];
  const imagemSource = primeiroItem?.prato.imagem 
    ? { uri: primeiroItem.prato.imagem } 
    : require('@/assets/images/comida.png');

  const tempoDecorrido = pedido.createdAt 
    ? formatDistanceToNow(new Date(pedido.createdAt), { locale: pt, addSuffix: true })
    : '';

  const handleReordenar = async () => {
    if (!pedido.restaurante?.documentId) return;
    
    setIsLoading(true);
    try {
      for (const item of pedido.itens) {
        if (item.prato.documentId) {
          await adicionarItem(item.prato.documentId, pedido.restaurante.documentId);
        }
      }
      onReordenar?.(pedido);
    } finally {
      setIsLoading(false);
    }
  };

  const nomePedido = pedido.itens.length > 1 
    ? `${primeiroItem?.prato.nome} +${pedido.itens.length - 1}`
    : primeiroItem?.prato.nome || 'Pedido';

  return (
    <PressableFeedback className="rounded-3xl">
      <PressableFeedback.Ripple />
      <Card className="flex p-2" variant="transparent">
        <Card.Body className="flex flex-row gap-2">
          <View className="flex flex-row items-center gap-2">
            <Skeleton variant="pulse" isLoading={isLoading} className="w-20 h-20 rounded-3xl">
              <Image className="w-20 h-20 rounded-3xl" source={imagemSource} />
            </Skeleton>
          </View>
          <View className="flex flex-1">
            <View className="flex justify-between flex-1">
              <Skeleton variant="pulse" isLoading={isLoading} className="h-5 rounded-3xl">
                <AppText 
                  className="font-titulo text-foreground text-[17px]" 
                  numberOfLines={1}
                >
                  {nomePedido}
                </AppText>
              </Skeleton>
              <Skeleton variant="pulse" isLoading={isLoading} className="w-14 h-5 rounded-3xl">
                <View className="flex flex-row items-center gap-2">
                  <Clock color={colorAccent} size={16} />
                  <AppText className="font-semibold text-green-800 dark:text-accent">
                    {tempoDecorrido}
                  </AppText>
                </View>
              </Skeleton>
            </View>
            <View className="flex flex-row justify-end">
              <Skeleton variant="pulse" isLoading={isLoading} className="w-16 mx-1 h-8 rounded-3xl">
                <Button 
                  variant="tertiary" 
                  size="sm"
                  onPress={handleReordenar}
                  isDisabled={isLoading}
                >
                  <Plus color={colorForeground} size={12} />
                  <Button.Label>adicionar</Button.Label>
                </Button>
              </Skeleton>
            </View>
          </View>
        </Card.Body>
      </Card>
    </PressableFeedback>
  );
}
