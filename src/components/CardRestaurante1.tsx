import { useRouter } from "expo-router";
import { MapPin, Play } from "lucide-react-native";
import { View } from "react-native";
import { CardRestauranteProps } from "./Props";
import StarRating from "./starRating";
import { ImageBackground } from "./ui/image-background";
import { Pressable } from "./ui/pressable";
import { Text } from "./ui/text";



export default function CardRestaurante1({
    documentId = "",
    nome = "Alitas",
    slogan = "Sabores que animam",
    localizacao = "Benfica",
    rating = 4.5,
    logotipo: imagem = require('@/assets/images/chiken.jpg'),
    onPress,
}: CardRestauranteProps) {
    
    const router = useRouter();

    const handlePress = () => {
        if (onPress) {
            onPress();
        } else {
            router.push(`/(home)/detalhesRestaurante/[documentId]`);
        }
        
        console.log('Restaurante clicado:', nome);
    };

    return (
        <Pressable 
            className="bg-white overflow-hidden h-34 flex flex-row p-2 gap-3"
            onPress={handlePress}
            style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 5,
                borderRadius: 30
            }}
        >
            <View className="h-[85px] w-[85px] rounded-[30px] overflow-hidden">
                <ImageBackground 
                    className="flex-1 w-full" 
                    source={ typeof imagem === "string" ? {uri: imagem}: imagem}
                />
            </View>

            <View className="flex flex-1 gap-3">
                <View>
                    <Text className="font-oleoscript-bold text-xl text-primaria">
                        {nome}
                    </Text>
                    <Text className="font-quicksand-bold text-terceira" numberOfLines={1}>
                        {slogan}
                    </Text>
                    <View className="flex flex-row">
                        <MapPin size={18} color={'gray'} />
                        <Text className="text-quarta font-quicksand-bold">
                            {localizacao}
                        </Text>
                    </View>
                    <StarRating rating={rating} />
                </View>
            </View>
            
            <View className="flex items-center justify-center w-12">
                <Play fill={'black'} />
            </View>
        </Pressable>
    );
}
