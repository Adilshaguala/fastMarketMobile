import { useCarrinho } from "@/src/contexts/carrinhoContext";
import { formatDistanceToNow } from "date-fns";
import { pt } from "date-fns/locale";
import { useRouter } from "expo-router";
import { Button, Card, PressableFeedback, Skeleton, useThemeColor } from "heroui-native";
import { Banknote, Clock, Trash2 } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Image, View } from "react-native";
import { AppText } from "../app-text";
import { PedidoProps } from "../Props";

interface CardHistoricoProps {
  pedido: PedidoProps;
  onApagar?: (pedido: PedidoProps) => Promise<void> | void;
}

type ItemHistoricoAgrupado = {
  pratoId: string;
  quantidade: number;
};

export default function CardHistorico({ pedido, onApagar }: CardHistoricoProps) {
  const isLoading = false;
  const colorAccent = useThemeColor('accent');
  const colorDanger = useThemeColor('danger');
  const { pedidos } = useCarrinho();
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const primeiroItem = pedido.itens[0];
  const pratoDetalheId = primeiroItem?.prato?.documentId;
  const imagemSource = primeiroItem?.prato.imagem
    ? { uri: primeiroItem.prato.imagem }
    : require('@/assets/images/comida.png');

  const tempoDecorrido = pedido.createdAt
    ? formatDistanceToNow(new Date(pedido.createdAt), { locale: pt, addSuffix: true })
    : '';

  const nomePedido = pedido.itens.length > 1
    ? `${primeiroItem?.prato.nome} +${pedido.itens.length - 1}`
    : primeiroItem?.prato.nome || 'Pedido';

  const totalPedido = useMemo(() => {
    if (typeof pedido.total === 'number' && Number.isFinite(pedido.total) && pedido.total > 0) {
      return pedido.total;
    }

    const subtotalItens = pedido.itens.reduce((acc, item) => {
      if (typeof item.subtotal === 'number' && Number.isFinite(item.subtotal)) {
        return acc + item.subtotal;
      }

      const preco = typeof item.prato?.preco === 'number' ? item.prato.preco : 0;
      const quantidade = typeof item.quantidade === 'number' && item.quantidade > 0 ? item.quantidade : 1;
      return acc + (preco * quantidade);
    }, 0);

    const entrega = typeof pedido.valorEntrega === 'number' ? pedido.valorEntrega : 0;
    const desconto = typeof pedido.desconto === 'number' ? pedido.desconto : 0;
    return Math.max(0, subtotalItens + entrega - desconto);
  }, [pedido.desconto, pedido.itens, pedido.total, pedido.valorEntrega]);

  const itensHistoricoAgrupados = useMemo<ItemHistoricoAgrupado[]>(() => {
    const mapa = new Map<string, number>();

    pedido.itens.forEach((item) => {
      const pratoId = item.prato?.documentId;
      if (!pratoId) return;

      const quantidade = typeof item.quantidade === 'number' && item.quantidade > 0 ? item.quantidade : 1;
      const existente = mapa.get(pratoId) ?? 0;
      mapa.set(pratoId, existente + quantidade);
    });

    return Array.from(mapa.entries()).map(([pratoId, quantidade]) => ({
      pratoId,
      quantidade,
    }));
  }, [pedido.itens]);

  const pedidoNoCarrinho = useMemo(() => {
    const restauranteId = pedido.restaurante?.documentId;
    if (!restauranteId) return null;

    return pedidos.find(
      (pedidoCarrinho) =>
        pedidoCarrinho.restaurante?.documentId === restauranteId && !pedidoCarrinho.submetido
    ) ?? null;
  }, [pedido.restaurante?.documentId, pedidos]);

  const quantidadeReordensNoCarrinho = useMemo(() => {
    if (!pedidoNoCarrinho || itensHistoricoAgrupados.length === 0) return 0;

    const pacotesPorItem = itensHistoricoAgrupados.map((itemHistorico) => {
      const itemCarrinho = pedidoNoCarrinho.itens.find(
        (item) => item.prato?.documentId === itemHistorico.pratoId
      );
      const quantidadeCarrinho = itemCarrinho?.quantidade ?? 0;
      return Math.floor(quantidadeCarrinho / itemHistorico.quantidade);
    });

    return pacotesPorItem.length > 0 ? Math.max(0, Math.min(...pacotesPorItem)) : 0;
  }, [itensHistoricoAgrupados, pedidoNoCarrinho]);

  const handleAbrirDetalhes = () => {
    if (!pratoDetalheId) return;
    router.push(`/(home)/pratoDetalhes/${pratoDetalheId}`);
  };

  const handleApagar = async (event?: any) => {
    event?.stopPropagation?.();
    if (!onApagar || isDeleting) return;

    try {
      setIsDeleting(true);
      await onApagar(pedido);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <PressableFeedback className="rounded-3xl" onPress={handleAbrirDetalhes}>
      <PressableFeedback.Ripple />
      <Card className="flex p-2" variant="transparent">
        <Card.Body className="flex flex-row gap-2">
          <View className="relative flex flex-row items-center gap-2">
            <Skeleton variant="pulse" isLoading={isLoading} className="w-20 h-20 rounded-3xl">
              <Image className="w-20 h-20 rounded-3xl" source={imagemSource} />
            </Skeleton>
            {quantidadeReordensNoCarrinho > 0 && (
              <View className="absolute -top-1 -right-1 bg-accent rounded-full min-w-5 h-5 items-center justify-center px-1">
                <AppText className="text-white text-[10px] font-bold">
                  {quantidadeReordensNoCarrinho}
                </AppText>
              </View>
            )}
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

              <Skeleton variant="pulse" isLoading={isLoading} className="w-24 h-5 rounded-3xl">
                <View className="flex flex-row items-center gap-1">
                  <Clock color={colorAccent} size={16} />
                  <AppText className="font-semibold text-green-800 text-[10px] dark:text-accent" numberOfLines={2}>
                    {tempoDecorrido}
                  </AppText>
                </View>
              </Skeleton>

              <Skeleton variant="pulse" isLoading={isLoading} className="w-28 h-5 rounded-3xl">
                <View className="flex flex-row items-center gap-1">
                  <Banknote color={colorAccent} size={14} />
                  <AppText className="font-semibold text-foreground" numberOfLines={1}>
                    {totalPedido.toFixed(2)} MT
                  </AppText>
                </View>
              </Skeleton>
            </View>

          </View>
          <View className="flex flex-row justify-end items-center gap-2 mt-1">
            <Button
              variant="danger-soft"
              size="sm"
              onPress={handleApagar}
              isDisabled={isDeleting || !onApagar}
              isIconOnly
            >
              <Trash2 size={20} color={colorDanger} />
            </Button>
          </View>
        </Card.Body>
      </Card>
    </PressableFeedback>
  );
}
