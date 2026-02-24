import { cancelarPedido } from '@/src/config/confStrapi';
import { useDialog } from '@/src/contexts/dialog-context';
import { useFeedback } from '@/src/contexts/feedback-context';
import { Clock } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Accordion, Avatar, Button, Card, Divider, useThemeColor } from 'heroui-native';
import { AppText } from '../app-text';
import { PedidoProps } from '../Props';
import { StatusChip } from '../StatusChipAnimado';
import CardPedidoStatus from './cardPedidoStatus';

interface CardRestauranteStatusProps {
  pedido: PedidoProps;
  onPedidoAtualizado?: () => void;
}

export default function CardRestauranteStatus({
  pedido,
  onPedidoAtualizado,
}: CardRestauranteStatusProps) {
  const imagemSource = pedido.restaurante?.logotipo
    ? { uri: pedido.restaurante.logotipo }
    : require('@/assets/images/restaurante1.png');

  const colorForeground = useThemeColor('foreground');
  const colorWarning = useThemeColor('warning');
  const { warning, success, danger } = useFeedback();
  const dialog = useDialog();

  const temposEntrega = useMemo(
    () =>
      pedido.itens
        .map((item) => item.prato.tempoEntrega)
        .filter((value): value is number => typeof value === 'number' && value > 0),
    [pedido.itens]
  );

  const tempoEstimado = useMemo(() => {
    if (temposEntrega.length === 0) {
      return 40;
    }

    const media =
      temposEntrega.reduce((acc, tempo) => acc + tempo, 0) / temposEntrega.length;

    return Math.max(10, Math.round(media * 2));
  }, [temposEntrega]);

  const statusComContagem =
    pedido.estado === 'em preparação' ||
    pedido.estado === 'pronto' ||
    pedido.estado === 'a caminho';

  const [minutosDecorridos, setMinutosDecorridos] = useState(0);
  const atrasoNotificadoRef = useRef(false);

  useEffect(() => {
    if (!statusComContagem) {
      setMinutosDecorridos(0);
      atrasoNotificadoRef.current = false;
      return;
    }

    const startIso = pedido.updatedAt ?? pedido.createdAt;
    if (!startIso) {
      setMinutosDecorridos(0);
      return;
    }

    const startDate = new Date(startIso);

    const update = () => {
      const diffMs = Date.now() - startDate.getTime();
      setMinutosDecorridos(Math.max(0, Math.round(diffMs / 60000)));
    };

    update();
    const interval = setInterval(update, 60000);

    return () => clearInterval(interval);
  }, [pedido.createdAt, pedido.updatedAt, statusComContagem]);

  useEffect(() => {
    if (!statusComContagem) return;

    if (minutosDecorridos > tempoEstimado && !atrasoNotificadoRef.current) {
      atrasoNotificadoRef.current = true;
      warning({
        label: 'Pedido atrasado',
        description: 'O pedido esta com atraso acima do tempo estimado.',
      });
    }
  }, [minutosDecorridos, statusComContagem, tempoEstimado, warning]);

  const podeCancelar =
    pedido.estado === 'pendente' ||
    (statusComContagem && minutosDecorridos >= 20);

  const handleCancelarPedido = useCallback(() => {
    dialog.show({
      title: 'Cancelar pedido',
      description: 'Tem certeza que deseja cancelar este pedido?',
      variant: 'warning',
      actions: [
        {
          label: 'Voltar',
          variant: 'tertiary',
        },
        {
          label: 'Cancelar',
          variant: 'danger',
          onPress: async () => {
            try {
              await cancelarPedido(pedido.documentId);
              success({
                label: 'Pedido cancelado',
                description: 'O pedido foi cancelado com sucesso.',
              });
              onPedidoAtualizado?.();
            } catch (error) {
              console.error('Erro ao cancelar pedido:', error);
              danger({
                label: 'Erro',
                description: 'Não foi possível cancelar o pedido.',
              });
            }
          },
        },
      ],
    });
  }, [danger, dialog, onPedidoAtualizado, pedido.documentId, success]);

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
          <View className="items-end gap-2">
            <View className="flex flex-row items-center gap-1.5">
              <Clock
                size={15}
                color={statusComContagem ? colorWarning : colorForeground}
              />
              <AppText className="font-semibold text-foreground">
                {statusComContagem
                  ? `${minutosDecorridos} / ${tempoEstimado} min`
                  : `Estimado: ${tempoEstimado} min`}
              </AppText>
            </View>
            <StatusChip status={pedido.estado} />

          </View>
        </View>

        <View>
          <Accordion variant="surface">
            <Accordion.Item value={`items_${pedido.documentId}`}>
              <Accordion.Trigger>
                <AppText className="text-foreground font-semibold">
                  Itens ({pedido.itens.length})
                </AppText>
                <Accordion.Indicator />
              </Accordion.Trigger>
              <Accordion.Content>
                {pedido.itens.map((item) => (
                  <View key={item.documentId}>
                    <Divider />
                    <CardPedidoStatus item={item} />
                  </View>
                ))}
              </Accordion.Content>
            </Accordion.Item>
          </Accordion>
          {podeCancelar && (
            <Button
              size="sm"
              variant="danger-soft"
              className="bg-danger-soft"
              onPress={handleCancelarPedido}
            >
              <Button.Label className="text-danger font-semibold">
                Cancelar
              </Button.Label>
            </Button>
          )}
        </View>
      </Card.Body>
    </Card>
  );
}
