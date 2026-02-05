import { Card, Chip, PressableFeedback, Skeleton, useThemeColor } from "heroui-native";
import { Image, View } from "react-native";
import { Clock } from "lucide-react-native";
import { useState } from "react";
import { AppText } from "../app-text";
import { StatusChip } from "../StatusChipAnimado";
import { ItemPedidoProps } from "../Props";

interface CardPedidoStatusProps {
  item: ItemPedidoProps;
  isLoading?: boolean;
}

export default function CardPedidoStatus({ item, isLoading = false }: CardPedidoStatusProps) {
  const colorForeground = useThemeColor('foreground');

  const imagemSource = item.prato.imagem 
    ? { uri: item.prato.imagem } 
    : require('@/assets/images/comida.png');

  return (
    <PressableFeedback className="rounded-3xl">
      <PressableFeedback.Ripple />
      <Card className="flex p-2">
        <Card.Body className="flex flex-row gap-2">
          <View className="flex flex-row items-center gap-2">
            <Skeleton variant="pulse" isLoading={isLoading} className="w-20 h-20 rounded-3xl">
              <Image 
                className="w-20 h-20 rounded-3xl" 
                source={imagemSource} 
              />
            </Skeleton>
          </View>
          
          <View className="flex flex-1">
            <View className="flex justify-between flex-1">
              <Skeleton variant="pulse" isLoading={isLoading} className="h-5 rounded-3xl">
                <AppText 
                  className="font-titulo text-foreground text-[17px]" 
                  numberOfLines={1}
                >
                  {item.prato.nome}
                </AppText>
              </Skeleton>
              
              <Skeleton variant="pulse" isLoading={isLoading} className="w-14 h-5 rounded-3xl">
                <View className="flex flex-row items-center gap-2">
                  <Clock size={16} color={colorForeground} />
                  <AppText className="font-bold text-foreground">
                    Qtd: {item.quantidade}
                  </AppText>
                </View>
              </Skeleton>
              
              <Skeleton variant="pulse" isLoading={isLoading} className="w-14 h-5 rounded-3xl">
                <StatusChip status={item.estado} />
              </Skeleton>
            </View>
          </View>
        </Card.Body>
      </Card>
    </PressableFeedback>
  );
}
