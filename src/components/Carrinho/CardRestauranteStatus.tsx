import { Accordion, Avatar, Card, Divider } from "heroui-native";
import { View } from "react-native";
import { AppText } from "../app-text";

import { PedidoProps } from "../Props";
import { StatusChip } from "../StatusChipAnimado";
import CardPedidoStatus from "./cardPedidoStatus";
import { formatDistanceToNow } from "date-fns";
import { pt } from "date-fns/locale";

interface CardRestauranteStatusProps {
  pedido: PedidoProps;
}

export default function CardRestauranteStatus({ pedido }: CardRestauranteStatusProps) {
  const imagemSource = pedido.restaurante?.logotipo 
    ? { uri: pedido.restaurante.logotipo } 
    : require('@/assets/images/restaurante1.png');

  const tempoDecorrido = pedido.createdAt 
    ? formatDistanceToNow(new Date(pedido.createdAt), { locale: pt, addSuffix: false })
    : '';

  return (
    <Card>
      <Card.Body className="flex">
        <View className="flex flex-row justify-between items-center">
          <View className="flex flex-row items-center gap-2 flex-1">
            <Avatar alt="restaurante" size="sm" variant="soft" color="default">
              <Avatar.Image source={imagemSource} />
              <Avatar.Fallback>
                {pedido.restaurante?.nome?.charAt(0) || 'R'}
              </Avatar.Fallback>
            </Avatar>
            <View>
              <AppText 
                className="font-titulo text-foreground text-lg flex-shrink"
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {pedido.restaurante?.nome || 'Restaurante'}
              </AppText>
            </View>
          </View>
          <View className="flex items-center justify-between gap-2">
            <AppText className="font-semibold text-foreground">{tempoDecorrido}</AppText>
            <StatusChip status={pedido.estado} />
          </View>
        </View>

        <View>
          <Accordion variant="surface">
            <Accordion.Item value={`items_${pedido.documentId}`}>
              <Accordion.Trigger>
                <AppText className="text-foreground font-semibold">
                  Items ({pedido.itens.length})
                </AppText>
                <Accordion.Indicator />
              </Accordion.Trigger>
              <Accordion.Content>
                {pedido.itens.map((item, index) => (
                  <View key={item.documentId}>
                    <Divider />
                    <CardPedidoStatus item={item} />
                  </View>
                ))}
              </Accordion.Content>
            </Accordion.Item>
          </Accordion>
        </View>
      </Card.Body>
    </Card>
  );
}
