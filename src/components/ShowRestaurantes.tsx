import { ScrollView, View } from "react-native";
import CardRestaurante from "./CardRestaurante1";
import { ShowRestauranteProps } from "./Props";
import { Text } from "./ui/text";

export default function ShowRestaurante({ 
    onScroll, 
    titulo = "Restaurantes",
    restaurantes = [],
    onRestaurantePress 
}: ShowRestauranteProps) {
    return (
        <View className="flex-1">
            <Text className="font-rubikdirt-regular text-5xl">
                {titulo}
            </Text>
            <ScrollView 
                onScroll={onScroll}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
            >
                
                <View className="flex flex-1 gap-3">
                    {restaurantes?.length ?(restaurantes.map((restaurante: any) => (
                        <CardRestaurante
                            key={restaurante.documentId}
                            documentId={restaurante.documentId}
                            nome={restaurante.nome}
                            slogan={restaurante.slogan}
                            localizacao={restaurante.localizacao}
                            rating={restaurante.rating}
                            logotipo={restaurante.logotipo}
                            onPress={() => onRestaurantePress?.(restaurante.documentId)}
                        />
                    ))
                    ): (<Text>Não tem nada aqui</Text>)}
                </View>
            </ScrollView>
        </View>
    )
}
