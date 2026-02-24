import { Image, TouchableOpacity, View } from "react-native";
import { Text } from "./Themed";
import { Box } from "./ui/box";

export default function EntrarRedes(){
    return (
        <Box className='flex-col items-center '>
            <Text className='font-bold text-lg '>Entrar com</Text>

            <Box className='flex-row justify-center gap-5 w-full'>
                <TouchableOpacity>
                    <View className='rounded-full p-2' >
                        <Image style={{ width: 50, height: 50 }} source={require('../assets/images/logo-google.png')} />
                    </View>
                </TouchableOpacity>

                <TouchableOpacity>
                    <View className='rounded-full p-2' >
                        <Image style={{ width: 50, height: 50 }} source={require('../assets/images/logo-facebook.png')} />
                    </View>
                </TouchableOpacity>

                <TouchableOpacity>
                    <View className='rounded-full p-2' >
                        <Image style={{ width: 50, height: 50 }} source={require('../assets/images/logo-twitter.png')} />
                    </View>
                </TouchableOpacity>
            </Box>
        </Box>
    )
}
