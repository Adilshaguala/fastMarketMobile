import { View, Alert, Image } from "react-native";
import { AppText } from "./app-text";
import { Accordion, Button, Divider, useThemeColor, useToast } from "heroui-native";
import { HandCoins, Printer } from "lucide-react-native";
import { useCarrinho } from "@/src/contexts/carrinhoContext";
import * as Print from 'expo-print';
import { shareAsync } from 'expo-sharing';
import * as Haptics from 'expo-haptics';


interface FaturaProps {
    selectedItems?: string[];
}

export default function Fatura({ selectedItems = [] }: FaturaProps) {
    const colorForeground = useThemeColor('foreground');
    const { pedidos } = useCarrinho();
    const { toast } = useToast();



    const toastError = (discription: string) => {
        toast.show({
            variant: 'danger',
            label: 'Erro ao fazer login!',
            description: discription,
            icon: (
                <Image
                    source={require('@/assets/images/icons/error.png')}
                    style={{ width: 32, height: 32 }}
                />
            ),
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    }

    


    // Filtrar apenas pedidos com itens selecionados (se houver seleção)
    const pedidosFiltrados = selectedItems.length > 0
        ? pedidos.map(pedido => ({
            ...pedido,
            itens: pedido.itens.filter(item => selectedItems.includes(item.documentId))
        })).filter(pedido => pedido.itens.length > 0)
        : pedidos;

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

    // Gerar HTML para impressão
    const gerarHTMLRecibo = () => {
        const dataHora = new Date().toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        return `
            <!DOCTYPE html>
            <html>
            <head>
                <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
                <style>
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }
                    body {
                        font-family: 'Helvetica', 'Arial', sans-serif;
                        padding: 20px;
                        background: #fff;
                        color: #000;
                        font-size: 14px;
                    }
                    .recibo {
                        max-width: 400px;
                        margin: 0 auto;
                        border: 2px solid #000;
                        padding: 20px;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 20px;
                        border-bottom: 2px dashed #000;
                        padding-bottom: 20px;
                    }
                    .logo {
                        width: 80px;
                        height: 80px;
                        margin: 0 auto 10px;
                        background: #FF6B35;
                        border-radius: 50%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                    }
                    .logo-text {
                        font-size: 24px;
                        font-weight: bold;
                        color: #fff;
                    }
                    .empresa-nome {
                        font-size: 24px;
                        font-weight: bold;
                        margin: 10px 0;
                        color: #FF6B35;
                    }
                    .empresa-info {
                        font-size: 12px;
                        color: #666;
                        margin: 5px 0;
                    }
                    .data-hora {
                        font-size: 12px;
                        text-align: center;
                        margin: 10px 0;
                        color: #666;
                    }
                    .restaurante {
                        margin: 20px 0;
                        padding: 15px;
                        background: #f9f9f9;
                        border-radius: 8px;
                    }
                    .restaurante-nome {
                        font-size: 16px;
                        font-weight: bold;
                        margin-bottom: 10px;
                        color: #000;
                        border-bottom: 1px solid #ddd;
                        padding-bottom: 5px;
                    }
                    .item {
                        display: flex;
                        justify-content: space-between;
                        margin: 8px 0;
                        padding: 5px 0;
                        border-bottom: 1px dotted #ddd;
                    }
                    .item-info {
                        flex: 1;
                    }
                    .item-nome {
                        font-size: 13px;
                        font-weight: 500;
                    }
                    .item-detalhes {
                        font-size: 11px;
                        color: #666;
                        margin-top: 2px;
                    }
                    .item-preco {
                        font-weight: bold;
                        white-space: nowrap;
                        margin-left: 10px;
                    }
                    .subtotal-restaurante {
                        text-align: right;
                        margin-top: 10px;
                        padding-top: 10px;
                        border-top: 1px solid #ddd;
                        font-weight: bold;
                        font-size: 14px;
                    }
                    .totais {
                        margin-top: 20px;
                        padding-top: 20px;
                        border-top: 2px dashed #000;
                    }
                    .linha-total {
                        display: flex;
                        justify-content: space-between;
                        margin: 10px 0;
                        font-size: 14px;
                    }
                    .linha-total.destaque {
                        font-size: 18px;
                        font-weight: bold;
                        color: #FF6B35;
                        padding-top: 10px;
                        border-top: 2px solid #000;
                    }
                    .footer {
                        margin-top: 30px;
                        text-align: center;
                        padding-top: 20px;
                        border-top: 2px dashed #000;
                        font-size: 12px;
                        color: #666;
                    }
                    .agradecimento {
                        font-size: 16px;
                        font-weight: bold;
                        margin: 10px 0;
                        color: #000;
                    }
                    @media print {
                        body {
                            padding: 0;
                        }
                        .recibo {
                            border: none;
                            max-width: 100%;
                        }
                    }
                </style>
            </head>
            <body>
                <div class="recibo">
                    <!-- Header -->
                    <div class="header">
                        <div class="empresa-nome">FastMarket</div>
                        <div class="empresa-info">Entrega Rápida de Comida</div>
                        <div class="empresa-info">📍 Maputo, Moçambique</div>
                        <div class="empresa-info">📞 +258 84 123 4567</div>
                        <div class="empresa-info">🌐 www.fastmarket.co.mz</div>
                    </div>

                    <div class="data-hora">
                        🕐 ${dataHora}
                    </div>

                    <!-- Pedidos por Restaurante -->
                    ${pedidosFiltrados.map(pedido => {
            const subtotalRestaurante = pedido.itens.reduce(
                (acc, item) => acc + (item.subtotal || 0),
                0
            );

            return `
                            <div class="restaurante">
                                <div class="restaurante-nome">
                                    🏪 ${pedido.restaurante?.nome || 'Restaurante'}
                                </div>
                                ${pedido.itens.map(item => `
                                    <div class="item">
                                        <div class="item-info">
                                            <div class="item-nome">${item.prato?.nome || 'Item'}</div>
                                            <div class="item-detalhes">
                                                ${item.quantidade}x • ${(item.prato?.preco || 0).toFixed(2)} MT cada
                                            </div>
                                        </div>
                                        <div class="item-preco">${(item.subtotal || 0).toFixed(2)} MT</div>
                                    </div>
                                `).join('')}
                                <div class="subtotal-restaurante">
                                    Subtotal: ${subtotalRestaurante.toFixed(2)} MT
                                </div>
                                ${pedido.valorEntrega > 0 ? `
                                    <div class="item-detalhes" style="text-align: right; margin-top: 5px;">
                                        🚚 Entrega: ${pedido.valorEntrega.toFixed(2)} MT
                                    </div>
                                ` : ''}
                            </div>
                        `;
        }).join('')}

                    <!-- Totais -->
                    <div class="totais">
                        <div class="linha-total">
                            <span>Subtotal (${totalItens} ${totalItens === 1 ? 'item' : 'itens'})</span>
                            <span>${subtotal.toFixed(2)} MT</span>
                        </div>
                        <div class="linha-total">
                            <span>Taxa de Entrega</span>
                            <span>${totalEntrega === 0 ? 'Grátis' : `${totalEntrega.toFixed(2)} MT`}</span>
                        </div>
                        ${totalDesconto > 0 ? `
                            <div class="linha-total" style="color: #22c55e;">
                                <span>💰 Desconto</span>
                                <span>-${totalDesconto.toFixed(2)} MT</span>
                            </div>
                        ` : ''}
                        <div class="linha-total destaque">
                            <span>TOTAL A PAGAR</span>
                            <span>${total.toFixed(2)} MT</span>
                        </div>
                    </div>

                    <!-- Footer -->
                    <div class="footer">
                        <div class="agradecimento">Obrigado pela sua preferência! </div>
                        <div style="margin: 10px 0;">
                            Acompanhe seu pedido pelo app
                        </div>
                        <div style="font-size: 10px; color: #999; margin-top: 10px;">
                            Recibo gerado automaticamente • Não é documento fiscal
                        </div>
                    </div>
                </div>
            </body>
            </html>
        `;
    };

    const handleImprimir = async () => {
        try {
            if (pedidosFiltrados.length === 0) {
                Alert.alert('Atenção', 'Não há itens para imprimir.');
                return;
            }

            // Gerar PDF
            const { uri } = await Print.printToFileAsync({
                html: gerarHTMLRecibo(),
                base64: false
            });

            // Compartilhar ou imprimir
            await shareAsync(uri, {
                UTI: '.pdf',
                mimeType: 'application/pdf'
            });

        } catch (error) {
            console.error('Erro ao imprimir:', error);
            toastError('Não foi possível gerar o recibo.');
        }
    };

    if (pedidos.length === 0) {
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