import { Card, PressableFeedback, useThemeColor } from "heroui-native";
import { MapPin, Play } from "lucide-react-native";
import { useState } from "react";
import { Image, View } from "react-native";
import { useAppTheme } from "../contexts/app-theme-context";
import { AppText } from "./app-text";
import { CardRestauranteProps } from "./Props";
import StarRating from "./starRating";



export default function CardRestaurante({
    documentId,
    nome,
    slogan,
    localizacao,
    rating,
    logotipo,
    onPress,
}: CardRestauranteProps) {
    const { isLight } = useAppTheme();
    const accentColor = useThemeColor('accent');
    const [isImageLoaded, setIsImageLoaded] = useState(false);




    const handlePress = () => {
        if (onPress) {
            onPress();
        }
    };

    return (
        <PressableFeedback
            className="rounded-3xl"
            onPress={handlePress}
        >
            <PressableFeedback.Ripple />
            <Card className="min-w-[310px] p-2 flex flex-row gap-2">
                <Card.Body className="justify-center items-center">
                    <Image
                        className="w-20 h-20 rounded-3xl"
                        source={logotipo != null ? { uri: logotipo } : require('@/assets/images/restaurante.png')}
                    />
                </Card.Body>

                <Card.Footer className="flex-1 flex flex-row">
                    <View className="flex-1 flex">
                        <AppText className="text-lg font-titulo text-accent" numberOfLines={1}>
                            {nome || 'Não definido'}
                        </AppText>

                        <AppText className="font-semibold text-foreground" numberOfLines={1}>
                            {slogan || 'Não definido'}
                        </AppText>

                        <View className="flex flex-row items-center">
                            <MapPin color={'#99a1af'} size={14} />
                            <AppText className="text-gray-400 font-semibold" numberOfLines={1}>
                                {localizacao || 'Não definido'}
                            </AppText>
                        </View>

                        <StarRating rating={rating || 0} color={accentColor} />
                    </View>

                    <View className="justify-center items-center">
                        <Play
                            color={isLight ? "black" : 'white'}
                            fill={isLight ? "black" : 'white'}
                        />
                    </View>
                </Card.Footer>
            </Card>
        </PressableFeedback>
    );
}
