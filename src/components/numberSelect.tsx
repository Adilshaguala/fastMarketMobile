import { View } from "react-native";
import { Pressable } from "./ui/pressable";
import { CircleMinus, CirclePlus } from "lucide-react-native";
import { Text } from "./ui/text";

export default function NumberSelect() {
    return (
        <View className="flex flex-row items-center gap-3">
            <Pressable>
                <CircleMinus size={32} />
            </Pressable>
            <Text className="text-2xl font-quicksand-bold">
                2
            </Text>
            <Pressable>
                <CirclePlus size={32} />
            </Pressable>
        </View>
    )
}
