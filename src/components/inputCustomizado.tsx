import { InputCustomizadoProps } from "@/type";
import { useState } from "react";
import { Image, Text, TextInput, View } from "react-native";



export default function InputCustomizado({ placeHolder = 'Introduza o texto', value, onChangetext, label, secureTextEntry = false, keyboardType = "default", leftIcon }: InputCustomizadoProps) {
    const [isFocus, setIsFocus] = useState(false)

    return (
        <View className="w-full flex-col gap-1 ">
            <Text style={{fontFamily:'Arial'}} className="">{label}</Text>
            <View className="border-2 rounded-full p-2 border-gray-400">
                <TextInput 
                    placeholder={placeHolder}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType={keyboardType}
                    secureTextEntry={secureTextEntry}
                    value={value}
                    onChangeText={onChangetext}
                    onFocus={()=>{setIsFocus(true)}}
                    onBlur={()=>{setIsFocus(false)}}
                    className=""
                                        
                />

            </View>

        </View>
    );


}
