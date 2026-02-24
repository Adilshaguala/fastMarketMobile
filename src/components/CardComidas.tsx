import { Button, Card, Popover, PressableFeedback, Surface, useThemeColor } from "heroui-native";
import { CircleMinus, CirclePlus, Plus, Trash2 } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Image, View } from "react-native";
import { useAppTheme } from "../contexts/app-theme-context";
import { useCarrinho } from "../contexts/carrinhoContext";
import { useColors } from "../func/cores";
import { AppText } from "./app-text";
import { CardProdutoProps } from "./Props";
import StarRating from "./starRating";

const FALLBACK_COMIDA_IMAGE = require('@/assets/images/comida.png');

const resolveImageSource = (value: any) => {
    if (typeof value === 'number') {
        return value;
    }

    if (typeof value === 'string' && value.trim().length > 0) {
        return { uri: value.trim() };
    }

    if (value && typeof value === 'object' && typeof value.uri === 'string' && value.uri.trim().length > 0) {
        return { uri: value.uri.trim() };
    }

    return FALLBACK_COMIDA_IMAGE;
};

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
    const { isLight } = useAppTheme();
    const { adicionarItem, atualizarQuantidade, removerItem, pedidos } = useCarrinho();
    const [isPopoverOpen, setIsPopoverOpen] = useState(false);
    const [hasImageError, setHasImageError] = useState(false);
    const cores = useColors();
    const imagemSource = useMemo(() => resolveImageSource(imagem), [imagem]);

    useEffect(() => {
        setHasImageError(false);
    }, [imagemSource]);

    const itemNoCarrinho = pedidos
        .flatMap(p => p.itens)
        .find(item => item.prato.documentId === documentId);

    const quantidadeAtual = itemNoCarrinho?.quantidade || 0;

    const podeAdicionar = Boolean(documentId && restauranteId && preco !== undefined && preco !== null);

    const handlePopoverChange = (open: boolean) => {
        if (!open) {
            setIsPopoverOpen(false);
        }
    };

    const handleOpenPopover = (e?: any) => {
        e?.stopPropagation?.();
        setIsPopoverOpen(true);
    };

    const handleAdicionar = (e?: any) => {
        e?.stopPropagation?.();

        if (!podeAdicionar) {
            console.error('Não é possível adicionar: faltam informações', {
                documentId,
                restauranteId,
                preco,
            });
            return;
        }

        if (itemNoCarrinho) {
            const novaQuantidade = itemNoCarrinho.quantidade + 1;
            void atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
        } else {
            void adicionarItem(documentId!, restauranteId!, {
                nome,
                preco,
                imagem,
            });
        }

        setIsPopoverOpen(true);
    };

    const handleDiminuir = (e?: any) => {
        e?.stopPropagation?.();
        if (!itemNoCarrinho) return;

        if (itemNoCarrinho.quantidade > 1) {
            const novaQuantidade = itemNoCarrinho.quantidade - 1;
            void atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
        } else {
            void removerItem(itemNoCarrinho.documentId);
            setIsPopoverOpen(false);
        }
    };

    const handleAumentar = (e?: any) => {
        e?.stopPropagation?.();
        if (!itemNoCarrinho) return;

        const novaQuantidade = itemNoCarrinho.quantidade + 1;
        void atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
    };

    const handleRemover = (e?: any) => {
        e?.stopPropagation?.();
        if (!itemNoCarrinho) return;

        void removerItem(itemNoCarrinho.documentId);
        setIsPopoverOpen(false);
    };

    return (
        <PressableFeedback className="rounded-3xl" onPress={onPress}>
            <PressableFeedback.Ripple />
            <Card className="p-0 min-w-[150px] rounded-3xl min-h-[230px] max-w-[150px] flex">
                <Card.Body className="flex-1">
                    <Image
                        className="absolute w-full h-full"
                        source={hasImageError ? FALLBACK_COMIDA_IMAGE : imagemSource}
                        resizeMode="cover"
                        onError={() => setHasImageError(true)}
                    />
                    {quantidadeAtual > 0 && (
                        <PressableFeedback className="absolute top-2 right-2" onPress={handleOpenPopover}>
                            <PressableFeedback.Ripple />
                            <View className="bg-accent rounded-full w-6 h-6 items-center justify-center">
                                <AppText className="text-white text-xs font-bold">
                                    {quantidadeAtual}
                                </AppText>
                            </View>
                        </PressableFeedback>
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

                    {quantidadeAtual > 0 && (
                        <Button
                            variant="danger-soft"
                            size="sm"
                            onPress={handleRemover}
                        >
                            <Trash2 size={18} color={cores.danger} />
                            <Button.Label className="text-danger font-semibold">
                                Remover
                            </Button.Label>
                        </Button>
                    )}

                    <Popover isOpen={isPopoverOpen} onOpenChange={handlePopoverChange}>
                        <Popover.Trigger asChild>
                            {quantidadeAtual == 0 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onPress={quantidadeAtual > 0 ? handleOpenPopover : handleAdicionar}
                                    isDisabled={quantidadeAtual === 0 && !podeAdicionar}
                                >
                                    <Plus size={18} color={accentColor} />
                                    <Button.Label className="text-accent font-semibold">
                                        {'Adicionar'}
                                    </Button.Label>
                                </Button>)
                            }
                        </Popover.Trigger>
                        <Popover.Portal>
                            <Popover.Overlay className="bg-background/40" />
                            <Popover.Content className="p-2">
                                <Popover.Arrow className="fill-surface" />
                                <View className="flex flex-row items-start gap-2">
                                    <View className="flex-1 flex flex-row items-center gap-2">
                                        <Image
                                            className="w-16 h-16 rounded-3xl shrink-0"
                                            source={hasImageError ? FALLBACK_COMIDA_IMAGE : imagemSource}
                                            resizeMode="cover"
                                            onError={() => setHasImageError(true)}
                                        />
                                        <AppText
                                            className="flex-1 text-foreground text-lg font-titulo dark:text-accent"
                                            numberOfLines={1}
                                        >
                                            {nome}
                                        </AppText>

                                    </View>
                                    <Popover.Close />
                                </View>
                                <View className='flex flex-row w-[300px] items-center p-1 py-2 gap-2'>

                                    <View className="flex flex-row gap-2 items-center">
                                        <Button
                                            isIconOnly
                                            variant="ghost"
                                            onPress={handleDiminuir}
                                            isDisabled={quantidadeAtual === 0}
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

                                        >
                                            <CirclePlus color={cores.foreground} size={20} />
                                        </Button>
                                    </View>
                                    <Surface>
                                        <AppText className="text-foreground font-semibold">A pagar: {quantidadeAtual*preco} MZN</AppText>
                                    </Surface>
                                </View>
                            </Popover.Content>
                        </Popover.Portal>
                    </Popover>
                </Card.Footer>
            </Card>
        </PressableFeedback>
    );
}




