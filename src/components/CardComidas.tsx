import { Button, Card, Popover, PressableFeedback, Skeleton, useThemeColor } from "heroui-native";
import { CircleMinus, CirclePlus, Plus, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { Image, View } from "react-native";
import { useAppTheme } from "../contexts/app-theme-context";
import { useCarrinho } from "../contexts/carrinhoContext";
import { useColors } from "../func/cores";
import { AppText } from "./app-text";
import { CardProdutoProps } from "./Props";
import StarRating from "./starRating";

export default function CardComidas({
    documentId,
    nome = "Produto",
    preco = 0,
    rating = 0,
    imagem,
    onPress,
    restauranteId,
}: CardProdutoProps & { restauranteId?: string }) {
    const accentColor = useThemeColor('accent');
    const { currentTheme, setTheme, isLight } = useAppTheme();
    const { adicionarItem, atualizarQuantidade, removerItem, pedidos } = useCarrinho();
    const [isLoading, setIsLoading] = useState(false);
    const cores = useColors();

    // ✅ Busca a quantidade atual do item no carrinho
    const itemNoCarrinho = pedidos
        .flatMap(p => p.itens)
        .find(item => item.prato.documentId === documentId);
    
    const quantidadeAtual = itemNoCarrinho?.quantidade || 0;

    // ✅ Verifica se pode adicionar ao carrinho
    const podeAdicionar = Boolean(documentId && restauranteId && preco !== undefined && preco !== null);

    const handleAdicionar = async (e?: any) => {
        e?.stopPropagation?.();
        
        if (!podeAdicionar) {
            console.error('Não é possível adicionar: faltam informações', {
                documentId,
                restauranteId,
                preco
            });
            return;
        }

        try {
            setIsLoading(true);
            
            if (itemNoCarrinho) {
                // Se já existe, aumenta a quantidade
                const novaQuantidade = itemNoCarrinho.quantidade + 1;
                await atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
            } else {
                // Se não existe, adiciona ao carrinho
                await adicionarItem(documentId!, restauranteId!);
            }
        } catch (error) {
            console.error('Erro ao adicionar item:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDiminuir = async (e?: any) => {
        e?.stopPropagation?.();
        if (!itemNoCarrinho) return;

        try {
            setIsLoading(true);
            
            if (itemNoCarrinho.quantidade > 1) {
                const novaQuantidade = itemNoCarrinho.quantidade - 1;
                await atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
            } else {
                await removerItem(itemNoCarrinho.documentId);
            }
        } catch (error) {
            console.error('Erro ao diminuir quantidade:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAumentar = async (e?: any) => {
        e?.stopPropagation?.();
        if (!itemNoCarrinho) return;

        try {
            setIsLoading(true);
            const novaQuantidade = itemNoCarrinho.quantidade + 1;
            await atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
        } catch (error) {
            console.error('Erro ao aumentar quantidade:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleRemover = async (e?: any) => {
        e?.stopPropagation?.();
        if (!itemNoCarrinho) return;

        try {
            setIsLoading(true);
            await removerItem(itemNoCarrinho.documentId);
        } catch (error) {
            console.error('Erro ao remover item:', error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <PressableFeedback className="rounded-3xl" onPress={onPress}>
            <PressableFeedback.Ripple />
            <Card className="p-0 min-w-[150px] rounded-3xl min-h-[230px] max-w-[150px] flex">
                <Card.Body className="flex-1">
                    <Image
                        className="absolute w-full h-full"
                        source={imagem != null ? { uri: imagem } : require('@/assets/images/chiken.jpg')}
                    />
                    {/* Badge mostrando quantidade no carrinho */}
                    {quantidadeAtual > 0 && (
                        <View className="absolute top-2 right-2 bg-accent rounded-full w-6 h-6 items-center justify-center">
                            <AppText className="text-white text-xs font-bold">
                                {quantidadeAtual}
                            </AppText>
                        </View>
                    )}
                </Card.Body>
                <Card.Footer className="flex justify-center p-1">
                    <AppText
                        className="text-foreground text-lg font-titulo dark:text-accent"
                        style={{ textAlign: 'center' }}
                        numberOfLines={1}
                    >
                        {nome}
                    </AppText>

                    <View className="flex flex-row justify-between px-2">
                        <AppText className="text-green-800 font-bold dark:text-foreground">
                            {preco} MT
                        </AppText>

                        <StarRating
                            size={14}
                            rating={rating}
                            maxStars={1}
                            color={isLight ? accentColor : 'white'}
                        />
                    </View>

                    <Button 
                        variant="ghost" 
                        size="sm" 
                        onPress={handleAdicionar} 
                        isDisabled={isLoading || !podeAdicionar}
                    >
                        <Plus size={18} color={accentColor} />

                        <Popover>
                            <Popover.Trigger asChild>
                                <Button.Label className="text-accent font-semibold">
                                    {quantidadeAtual > 0 ? 'Adicionado' : 'Adicionar'}
                                </Button.Label>
                            </Popover.Trigger>
                            <Popover.Portal>
                                <Popover.Overlay className="bg-background/40" />
                                <Popover.Close />
                                <Popover.Content>
                                    <View className='flex flex-row w-[300px] items-center p-1 py-2 gap-1'>
                                        <View className="flex flex-row justify-between">
                                            <Skeleton variant="pulse" isLoading={isLoading} className="w-28 h-6 my-1 rounded-3xl">
                                                <View className="flex flex-row gap-2 items-center">
                                                    <Button 
                                                        isIconOnly 
                                                        variant="ghost" 
                                                        onPress={handleDiminuir}
                                                        isDisabled={isLoading || quantidadeAtual === 0}
                                                    >
                                                        <CircleMinus color={cores.foreground} size={20} />
                                                    </Button>
                                                    <AppText className="font-semibold text-foreground">
                                                        {quantidadeAtual}
                                                    </AppText>
                                                    <Button 
                                                        isIconOnly 
                                                        variant="ghost" 
                                                        onPress={handleAumentar}
                                                        isDisabled={isLoading}
                                                    >
                                                        <CirclePlus color={cores.foreground} size={20} />
                                                    </Button>
                                                </View>
                                            </Skeleton>
                                        </View>

                                        <Button 
                                            size='sm' 
                                            className='flex flex-1' 
                                            onPress={handleAdicionar}
                                            isDisabled={isLoading || !podeAdicionar}
                                        >
                                            <Button.Label>
                                                {quantidadeAtual > 0 ? 'Adicionar +1' : 'Adicionar'}
                                            </Button.Label>
                                        </Button>
                                        
                                        {quantidadeAtual > 0 && (
                                            <Button 
                                                variant="danger-soft" 
                                                className="bg-danger-soft" 
                                                size="sm"
                                                onPress={handleRemover}
                                                isDisabled={isLoading}
                                            >
                                                <Trash2 color={cores.danger} />
                                            </Button>
                                        )}
                                    </View>
                                </Popover.Content>
                            </Popover.Portal>
                        </Popover>
                    </Button>
                </Card.Footer>
            </Card>
        </PressableFeedback>
    );
}