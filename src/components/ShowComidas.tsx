import { ScrollView, View } from "react-native";
import CardProduto from "./CardProduto";
import { ShowComidasProps } from "./Props";
import { AppText } from "./app-text";


export default function ShowComidas({ 
    titulo = "Comidas",
    produtos = [],
    onScroll,
    onProductoPress,
    onProductoAdicionar
}: ShowComidasProps) {
    
    const produtosEmPares = [];
    for (let i = 0; i < produtos.length; i += 2) {
        produtosEmPares.push(produtos.slice(i, i + 2));
    }

    return (
        <View className="flex-1">
            <AppText className="font-rubikdirt-regular text-5xl" style={{marginBottom: 16}}>
                {titulo}
            </AppText>
            <ScrollView
                onScroll={onScroll}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
            >
                <View className="flex flex-1 gap-3">
                    {produtosEmPares.length > 0 ? (
                        produtosEmPares.map((par, index) => (
                            <View key={index} className="flex flex-row gap-2" style={{height: 240}}>
                                {par.map((produto) => (
                                    <CardProduto
                                        key={produto.documentId}
                                        nome={produto.nome}
                                        preco={produto.preco}
                                        rating={produto.rating}
                                        imagem={produto.imagem}
                                        onPress={() => {
                                            if(!produto.documentId) return
                                            onProductoPress?.(produto.documentId)}}
                                        onAdicionar={() => onProductoAdicionar?.(produto)}
                                    />
                                ))}
                                {par.length === 1 && <View className="flex-1" />}
                            </View>
                        ))
                    ) : (
                        <View className="flex items-center justify-center p-10">
                            <AppText className="font-quicksand-bold text-gray-500 text-center">
                                Nenhum produto disponível
                            </AppText>
                        </View>
                    )}
                </View>

            </ScrollView>
        </View>
    );
}
