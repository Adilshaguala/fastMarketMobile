import { Accordion } from "heroui-native";
import { View } from "react-native";
import { AppText } from "../app-text";
import { PedidoProps } from "../Props";

interface FaturaRestauranteProps {
  pedido: PedidoProps;
}

export function FaturaRestaurante({ pedido }: FaturaRestauranteProps) {
  // ✅ CORREÇÃO: Garantir valores padrão para evitar null/undefined
  const subtotal = pedido.itens.reduce((acc, item) => acc + (item.subtotal || 0), 0);
  const valorEntrega = pedido.valorEntrega || 0;
  const desconto = pedido.desconto || 0;
  const total = subtotal + valorEntrega - desconto;

  return (
    <Accordion variant="surface">
      <Accordion.Item value={`fatura_${pedido.documentId}`}>
        <Accordion.Trigger>
          <AppText className="text-foreground">
            Despesas de {pedido.restaurante?.nome || 'Restaurante'}
          </AppText>
          <Accordion.Indicator />
        </Accordion.Trigger>
        <Accordion.Content>
          <View className="flex gap-2 p-2">
            <View className="flex flex-row justify-between">
              <AppText className="text-foreground">Subtotal:</AppText>
              <AppText className="text-foreground font-semibold">
                {subtotal.toFixed(2)} MZN
              </AppText>
            </View>
            <View className="flex flex-row justify-between">
              <AppText className="text-foreground">Entrega:</AppText>
              <AppText className="text-foreground font-semibold">
                {valorEntrega.toFixed(2)} MZN
              </AppText>
            </View>
            {desconto > 0 && (
              <View className="flex flex-row justify-between">
                <AppText className="text-foreground">Desconto:</AppText>
                <AppText className="text-accent font-semibold">
                  -{desconto.toFixed(2)} MZN
                </AppText>
              </View>
            )}
            <View className="flex flex-row justify-between border-t border-surface pt-2">
              <AppText className="text-foreground font-bold">Total:</AppText>
              <AppText className="text-foreground font-bold">
                {total.toFixed(2)} MZN
              </AppText>
            </View>
          </View>
        </Accordion.Content>
      </Accordion.Item>
    </Accordion>
  );
}
