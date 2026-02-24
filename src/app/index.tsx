// app/index.tsx
import { Redirect } from 'expo-router';
import { useAuth } from '@/src/config/AuthContext';
import { Image, View } from 'react-native';
import { Spinner } from 'heroui-native';

export default function Index() {
    const { isLoggedIn, loading } = useAuth();

    // Mostra loading enquanto verifica autenticação
    if (loading) {
        return (
            <View className="flex-1 items-center justify-center bg-background">
                <Image source={require("@/assets/images/logo-dark.png")} style={{
                    height: 120,
                    width: 145,
                }} />
                <Spinner size='lg' />
            </View>
        );
    }

    // Redireciona baseado no estado de autenticação
    if (isLoggedIn) {
        return <Redirect href="/(home)/(tabs)/explorar" />;
    }

    return <Redirect href="/(auth)/auth" />;
}
