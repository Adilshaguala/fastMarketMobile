import * as Print from 'expo-print';
import { shareAsync } from 'expo-sharing';
import type { PedidoProps } from '@/src/components/Props';

type ReciboOptions = {
  pedidos: PedidoProps[];
  selectedItems?: string[];
  isPaid?: boolean;
};

type ReciboResult =
  | { ok: true }
  | { ok: false; reason: 'empty' };

const filtrarPedidos = (pedidos: PedidoProps[], selectedItems: string[]) => {
  if (selectedItems.length === 0) {
    return [];
  }

  return pedidos
    .map((pedido) => ({
      ...pedido,
      itens: pedido.itens.filter((item) =>
        selectedItems.includes(item.documentId)
      ),
    }))
    .filter((pedido) => pedido.itens.length > 0);
};

const calcularTotais = (pedidosFiltrados: PedidoProps[]) => {
  let subtotal = 0;
  let totalEntrega = 0;
  let totalDesconto = 0;
  let totalItens = 0;

  pedidosFiltrados.forEach((pedido) => {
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

export const gerarHTMLRecibo = ({
  pedidos,
  selectedItems = [],
  isPaid = false,
}: ReciboOptions) => {
  const pedidosFiltrados = filtrarPedidos(pedidos, selectedItems);
  const { subtotal, totalEntrega, totalDesconto, total, totalItens } =
    calcularTotais(pedidosFiltrados);

  const dataHora = new Date().toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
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
              ${pedidosFiltrados
                .map((pedido) => {
                  const subtotalRestaurante = pedido.itens.reduce(
                    (acc, item) => acc + (item.subtotal || 0),
                    0
                  );

                  return `
                      <div class="restaurante">
                          <div class="restaurante-nome">
                              🏪 ${pedido.restaurante?.nome || 'Restaurante'}
                          </div>
                          ${pedido.itens
                            .map(
                              (item) => `
                              <div class="item">
                                  <div class="item-info">
                                      <div class="item-nome">${
                                        item.prato?.nome || 'Item'
                                      }</div>
                                      <div class="item-detalhes">
                                          ${item.quantidade}x • ${(
                                item.prato?.preco || 0
                              ).toFixed(2)} MT cada
                                      </div>
                                  </div>
                                  <div class="item-preco">${(
                                    item.subtotal || 0
                                  ).toFixed(2)} MT</div>
                              </div>
                          `
                            )
                            .join('')}
                          <div class="subtotal-restaurante">
                              Subtotal: ${subtotalRestaurante.toFixed(2)} MT
                          </div>
                          ${
                            pedido.valorEntrega > 0
                              ? `
                              <div class="item-detalhes" style="text-align: right; margin-top: 5px;">
                                  🚚 Entrega: ${pedido.valorEntrega.toFixed(2)} MT
                              </div>
                          `
                              : ''
                          }
                      </div>
                  `;
                })
                .join('')}

              <!-- Totais -->
              <div class="totais">
                  <div class="linha-total">
                      <span>Subtotal (${totalItens} ${
    totalItens === 1 ? 'item' : 'itens'
  })</span>
                      <span>${subtotal.toFixed(2)} MT</span>
                  </div>
                  <div class="linha-total">
                      <span>Taxa de Entrega</span>
                      <span>${
                        totalEntrega === 0
                          ? 'Grátis'
                          : `${totalEntrega.toFixed(2)} MT`
                      }</span>
                  </div>
                  ${
                    totalDesconto > 0
                      ? `
                      <div class="linha-total" style="color: #22c55e;">
                          <span>💰 Desconto</span>
                          <span>-${totalDesconto.toFixed(2)} MT</span>
                      </div>
                  `
                      : ''
                  }
                  <div class="linha-total">
                      <span>Pagamento</span>
                      <span>${isPaid ? 'Pago' : 'Não Pago'}</span>
                  </div>
                  <div class="linha-total destaque">
                      <span>TOTAL A PAGAR</span>
                      <span>${total.toFixed(2)} MT</span>
                  </div>
              </div>

              <!-- Footer -->
              <div class="footer">
                  <div class="agradecimento">Obrigado pela sua preferência!</div>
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

export async function imprimirRecibo({
  pedidos,
  selectedItems = [],
  isPaid = false,
}: ReciboOptions): Promise<ReciboResult> {
  const pedidosFiltrados = filtrarPedidos(pedidos, selectedItems);

  if (pedidosFiltrados.length === 0) {
    return { ok: false, reason: 'empty' };
  }

  const { uri } = await Print.printToFileAsync({
    html: gerarHTMLRecibo({ pedidos, selectedItems, isPaid }),
    base64: false,
  });

  await shareAsync(uri, {
    UTI: '.pdf',
    mimeType: 'application/pdf',
  });

  return { ok: true };
}
