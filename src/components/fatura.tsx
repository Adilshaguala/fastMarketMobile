import { View } from "react-native";
import { AppText } from "./app-text";
import { Accordion, Button, Divider, useThemeColor } from "heroui-native";
import { HandCoins, Printer } from "lucide-react-native";
import { useCarrinho } from "@/src/contexts/carrinhoContext";
import { useFeedback } from "@/src/contexts/feedback-context";
import { imprimirRecibo } from "@/src/helpers/utils/recibo";

interface FaturaProps {
    selectedItems?: string[];
}

export default function Fatura({ selectedItems = [] }: FaturaProps) {
    const colorForeground = useThemeColor('foreground');
    const { pedidos } = useCarrinho();
    const { danger, warning } = useFeedback();

    const toastError = (discription: string) => {
        danger({
            label: 'Erro',
            description: discription,
        });
    };

    // Filtrar apenas pedidos com itens selecionados (se houver seleção)
    const pedidosFiltrados = selectedItems.length > 0
        ? pedidos
            .map(pedido => ({
                ...pedido,
                itens: pedido.itens.filter(item => selectedItems.includes(item.documentId)),
            }))
            .filter(pedido => pedido.itens.length > 0)
        : [];

    // Calcular totais
    const calcularTotais = () => {
        let subtotal = 0;
        let totalEntrega = 0;
        let totalDesconto = 0;
        let totalItens = 0;

        pedidosFiltrados.forEach(pedido => {
            const subtotalPedido = pedido.itens.reduce((acc, item) => {
                totalItens++;
                return acc + (item.subtotal || 0);
            }, 0);

            subtotal += subtotalPedido;
            totalEntrega += pedido.valorEntrega || 0;
            totalDesconto += pedido.desconto || 0;
        });

        const total = subtotal + totalEntrega - totalDesconto;

        return { subtotal, totalEntrega, totalDesconto, total, totalItens };
    };

    const { subtotal, totalEntrega, totalDesconto, total, totalItens } = calcularTotais();

    const handleImprimir = async () => {
        try {
            const result = await imprimirRecibo({
                pedidos,
                selectedItems,
                isPaid: false,
            });

            if (!result.ok) {
                warning({
                    label: 'Atenção',
                    description: 'Não há itens para imprimir.',
                });
            }
        } catch (error) {
            console.error('Erro ao imprimir:', error);
            toastError('Não foi possível gerar o recibo.');
        }
    };

    if (pedidosFiltrados.length === 0) {
        return null;
    }

    return (
        <Accordion variant="surface">
            <Accordion.Item value={'fatura'}>
                <Accordion.Trigger>
                    <View className="flex flex-row flex-1 gap-2 items-center">
                        <HandCoins color={colorForeground} />
                        <AppText className="text-foreground text-[16px] font-semibold">
                            Fatura
                        </AppText>
                    </View>
                    <Accordion.Indicator />
                </Accordion.Trigger>
                <Accordion.Content className="flex gap-2">
                    {/* Resumo por Restaurante */}
                    {pedidosFiltrados.length > 1 && (
                        <>
                            <AppText className="text-foreground font-semibold text-sm mb-2">
                                Pedidos por Restaurante:
                            </AppText>
                            {pedidosFiltrados.map(pedido => {
                                const subtotalRestaurante = pedido.itens.reduce(
                                    (acc, item) => acc + (item.subtotal || 0),
                                    0
                                );
                                return (
                                    <View key={pedido.documentId} className="mb-2 pl-2">
                                        <View className="flex flex-row justify-between">
                                            <AppText className="text-foreground font-medium text-xs">
                                                {pedido.restaurante?.nome} ({pedido.itens.length} {pedido.itens.length === 1 ? 'item' : 'itens'})
                                            </AppText>
                                            <AppText className="text-foreground font-medium text-xs">
                                                {subtotalRestaurante.toFixed(2)} MT
                                            </AppText>
                                        </View>
                                    </View>
                                );
                            })}
                            <Divider className="bg-gray-300 my-2" />
                        </>
                    )}

                    {/* Subtotal de Itens */}
                    <View className="flex flex-row justify-between">
                        <AppText className="text-foreground font-medium">
                            Subtotal ({totalItens} {totalItens === 1 ? 'item' : 'itens'})
                        </AppText>
                        <AppText className="text-foreground font-semibold">
                            {subtotal.toFixed(2)} MT
                        </AppText>
                    </View>

                    <Divider className="bg-gray-300" />

                    {/* Taxa de Entrega */}
                    <View className="flex flex-row justify-between">
                        <AppText className="text-foreground font-medium">
                            Taxa de Entrega
                        </AppText>
                        <AppText className="text-foreground font-semibold">
                            {totalEntrega === 0 ? 'Grátis' : `${totalEntrega.toFixed(2)} MT`}
                        </AppText>
                    </View>

                    <Divider className="bg-gray-300" />

                    {/* Desconto */}
                    <View className="flex flex-row justify-between">
                        <AppText className="text-foreground font-medium">
                            Desconto
                        </AppText>
                        <AppText className="text-green-600 font-semibold">
                            {totalDesconto > 0 ? `-${totalDesconto.toFixed(2)} MT` : '0 MT'}
                        </AppText>
                    </View>

                    <Divider className="bg-gray-300" />

                    {/* Total */}
                    <View className="flex flex-row justify-between">
                        <AppText className="text-accent font-bold text-lg">
                            Total
                        </AppText>
                        <AppText className="text-accent font-bold text-lg">
                            {total.toFixed(2)} MT
                        </AppText>
                    </View>

                    {/* Botão Imprimir */}
                    <Button
                        size="sm"
                        variant='tertiary'
                        onPress={handleImprimir}
                    >
                        <Printer size={18} color={colorForeground} />
                        <Button.Label className="text-foreground">
                            Imprimir Recibo
                        </Button.Label>
                    </Button>
                </Accordion.Content>
            </Accordion.Item>
        </Accordion>
    );
}
