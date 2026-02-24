import { View } from "react-native";
import { Button, ButtonIcon, ButtonText } from "./ui/button";
import { AddIcon } from "./ui/icon";
import { ImageBackground } from "./ui/image-background";
import { Text } from "./ui/text";
import StarRating from "./starRating";
import { Pressable } from "./ui/pressable";
import { CardProdutoProps } from "./Props";
import { router } from "expo-router";



export default function CardProduto({
    nome = "Pernas de Frango",
    preco = 350,
    rating = 4.4,
    imagem = require('@/assets/images/chiken.jpg'),
    onPress,
    onAdicionar
}: CardProdutoProps) {

    const handleCardPress = () => {
        onPress?.();
    };

    const handleAdicionarPress = () => {
        onAdicionar?.();
    };

    return (
        <Pressable
            onPress={handleCardPress}
            className="bg-white flex-1 rounded-3xl overflow-hidden"
            style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 5,
                width: 180
            }}
        >
            <ImageBackground className="flex-1 w-full" style={{backgroundPosition:"center", backgroundSize: "cover"}} source={ typeof imagem === "string" ? {uri: imagem}: imagem}>
            </ImageBackground>

            <View className="p-2 items-center">
                <Text className="font-oleoscript-regular text-xl text-secundaria text-center" numberOfLines={1}>
                    {nome}
                </Text>

                <View className="flex flex-row justify-between w-full">
                    <Text className="font-quicksand-bold text-terceira flex-1">
                        {preco} MZN
                    </Text>
                    <StarRating rating={rating} maxStars={1} />
                </View>

                <Button
                    variant="link"
                    className="text-primaria"
                    onPress={handleAdicionarPress}
                >
                    <ButtonIcon className="text-primaria" as={AddIcon} />
                    <ButtonText className="text-primaria">
                        adicionar
                    </ButtonText>
                </Button>
            </View>
        </Pressable>
    )
}
