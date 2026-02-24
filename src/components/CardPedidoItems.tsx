/**import { CheckIcon, Minus, Plus, Trash2 } from "lucide-react-native";
import { Box } from "./ui/box";
import { Checkbox, CheckboxIcon, CheckboxIndicator } from "./ui/checkbox";
import { View } from "./Themed";
import { ImageBackground } from "./ui/image-background";
import { Text } from "./ui/text";
import { Pressable } from "./ui/pressable";

export default function CardPedidoItems() {
    return (
        <Box className="flex flex-row bg-white p-2 rounded-2xl justify-between items-center gap-2" style={{
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
        }}>

            <Checkbox value="" isDisabled={false} isInvalid={false} size="lg" className="p-3">
                <CheckboxIndicator className="rounded-full">
                    <CheckboxIcon as={CheckIcon} />
                </CheckboxIndicator>
            </Checkbox>
            <View className="w-28 rounded-2xl overflow-hidden">
                <ImageBackground className="flex-1 w-full" source={require('@/assets/images/chiken.jpg')}>
                </ImageBackground>
            </View>
            <View className="flex-1 flex ">
                <Text className="font-quicksand-bold text-lg text-secundaria">
                    Pernas de Frango 
                </Text>
                <Text className="font-quicksand-bold text-primaria text-lg">
                    250 MZN
                </Text>
                <View className="flex flex-row items-center gap-3">
                    <Pressable>
                        <Minus size={22} />
                    </Pressable>
                    <Text className="text-2xl font-quicksand-bold">
                        2
                    </Text>
                    <Pressable>
                        <Plus size={22} />
                    </Pressable>
                </View>
            </View>
            <Pressable>
                <Trash2 />
            </Pressable>

        </Box>
    )
}*/
