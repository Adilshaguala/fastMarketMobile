import { Tabs, usePathname, useSegments } from "expo-router";
import { HomeIcon, ShoppingCartIcon, UserCircle2Icon } from "lucide-react-native";
import { useAppTheme } from "@/src/contexts/app-theme-context";
import { useThemeColor } from "heroui-native";

export default function Layout() {
    const segments = useSegments();
    const pathname = usePathname();
    const { isLight } = useAppTheme();
    const accentColor = useThemeColor('accent');
    const bgColor = useThemeColor('surface');


    console.log('Rota ativa:', pathname);
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: true,
                tabBarInactiveTintColor: "#999",
                tabBarActiveTintColor: accentColor,
                tabBarStyle: {
                    backgroundColor: bgColor,
                    position: "absolute",
                    overflow: "hidden",
                    borderRadius: 20,
                    margin: 10,
                    padding: 5,
                    left: 10,
                    right: 10,
                },

            }}
        >
            <Tabs.Screen
                name="explorar"
                options={{
                    headerShown: false,
                    title: "Explorar",
                    tabBarIcon: ({ color, size }) => <HomeIcon color={color} size={size} />,
                }}
            />
            <Tabs.Screen

                name="carrinho"
                options={{
                    headerShown: false,
                    title: "Carrinho",
                    tabBarIcon: ({ color, size }) => <ShoppingCartIcon color={color} size={size} />

                }}
            />
            <Tabs.Screen
                name="perfil"
                options={{
                    headerShown: false,
                    title: "Perfil",
                    tabBarIcon: ({ focused, color, size }) => (
                        <UserCircle2Icon color={color} size={size} />),

                }}
            />



        </Tabs>
    )



}
