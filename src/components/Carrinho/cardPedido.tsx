import { Button, Card, Checkbox, PressableFeedback, Skeleton, useThemeColor } from "heroui-native";
import { Image, View } from "react-native";
import { Banknote, CircleMinus, CirclePlus, Clock, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { AppText } from "../app-text";
import { ItemPedidoProps } from "../Props";
import { useCarrinho } from "@/src/contexts/carrinhoContext";

interface CardPedidoComponentProps {
  item: ItemPedidoProps;
  isSelected: boolean;
  onSelectChange: (selected: boolean) => void;
  isLoading?: boolean;
}

export default function CardPedido({ 
  item, 
  isSelected, 
  onSelectChange,
  isLoading: externalLoading 
}: CardPedidoComponentProps) {
  const { atualizarQuantidade, removerItem } = useCarrinho();
  const [isUpdating, setIsUpdating] = useState(false);
  
  const colorForeground = useThemeColor('foreground');
  const colorAccent = useThemeColor('accent');
  const colorSurfaceForeground = useThemeColor('surface');
  const colorDanger = useThemeColor("danger");
  
  const isLoading = externalLoading || isUpdating;

  const handleIncrementar = async () => {
    setIsUpdating(true);
    try {
      await atualizarQuantidade(item.documentId, item.quantidade + 1);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDecrementar = async () => {
    setIsUpdating(true);
    try {
      await atualizarQuantidade(item.documentId, item.quantidade - 1);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRemover = async () => {
    setIsUpdating(true);
    try {
      await removerItem(item.documentId);
    } finally {
      setIsUpdating(false);
    }
  };

  const imagemSource = item.prato.imagem 
    ? { uri: item.prato.imagem } 
    : require('@/assets/images/comida.png');

  return (
    <PressableFeedback className="rounded-3xl">
      <PressableFeedback.Ripple />
      <Card className="flex p-2">
        <Card.Body className="flex flex-row gap-2">
          <View className="flex flex-row items-center gap-2">
            <Skeleton variant="pulse" isLoading={isLoading} className="w-5 h-5 rounded">
              <Checkbox isSelected={isSelected} onSelectedChange={onSelectChange}>
                <Checkbox.Indicator />
              </Checkbox>
            </Skeleton>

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
                  <Banknote color={colorAccent} size={14} />
                  <AppText className="font-semibold text-green-800 dark:text-accent">
                    {item.subtotal?.toFixed(2)} MZN
                  </AppText>
                </View>
              </Skeleton>
              
              <Skeleton variant="pulse" isLoading={isLoading} className="w-14 h-5 rounded-3xl">
                <View className="flex flex-row items-center gap-2">
                  <Clock size={14} color={colorForeground} />
                  <AppText className="font-bold text-foreground text-[12px]">
                    15 min - 20 min
                  </AppText>
                </View>
              </Skeleton>
            </View>
            
            <View className="flex flex-row justify-between">
              <Skeleton variant="pulse" isLoading={isLoading} className="w-28 h-6 my-1 rounded-3xl">
                <View className="flex flex-row gap-2 items-center">
                  <Button 
                    isIconOnly 
                    size="sm" 
                    variant="ghost"
                    onPress={handleDecrementar}
                    isDisabled={isUpdating}
                  >
                    <CircleMinus fill={colorForeground} color={colorSurfaceForeground} />
                  </Button>
                  <AppText className="font-semibold text-foreground text-[18px]">
                    {item.quantidade}
                  </AppText>
                  <Button 
                    isIconOnly 
                    size="sm" 
                    variant="ghost"
                    onPress={handleIncrementar}
                    isDisabled={isUpdating}
                  >
                    <CirclePlus fill={colorForeground} color={colorSurfaceForeground} />
                  </Button>
                </View>
              </Skeleton>
              
              <Skeleton variant="pulse" isLoading={isLoading} className="w-10 h-8 rounded-3xl">
                <Button 
                  variant="danger-soft" 
                  className="bg-danger-soft" 
                  size="sm"
                  onPress={handleRemover}
                  isDisabled={isUpdating}
                >
                  <Trash2 color={colorDanger} />
                </Button>
              </Skeleton>
            </View>
          </View>
        </Card.Body>
      </Card>
    </PressableFeedback>
  );
}
