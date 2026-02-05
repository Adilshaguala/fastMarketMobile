import { AppText } from "@/src/components/app-text";
import BannerCarousel from "@/src/components/barner";
import CardComidas from "@/src/components/CardComidas";
import CardComidasSkeleton from "@/src/components/cardComidasSkeleton";
import CardRestaurante from "@/src/components/CardRestaurante";
import CardRestauranteSkeleton from "@/src/components/CardRestauranteSkeleton";
import { BannersProps } from "@/src/components/Props";
import { ThemeTogglePersonalisado } from "@/src/components/theme-toggle-personalisado";
import { useAuth } from "@/src/config/AuthContext";
import { buscaCardRestaurantesPaginado, buscarProdutosParaCardPaginado } from "@/src/config/confStrapi";
import { useAppTheme } from "@/src/contexts/app-theme-context";
import { useInfiniteQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from "expo-linear-gradient";
import { router, useRouter } from "expo-router";
import { Avatar, Button, Popover, ScrollShadow, Skeleton, TextField, useThemeColor } from "heroui-native";
import { Cog, LogOut, Search, ShoppingCart, UserPen, UserRound } from "lucide-react-native";
import { useCallback } from "react";
import { ActivityIndicator, Dimensions, Image, Platform, RefreshControl, ScrollView, View } from "react-native";
import Animated, {
    Extrapolate,
    interpolate,
    useAnimatedScrollHandler,
    useAnimatedStyle,
    useSharedValue,
    withTiming
} from 'react-native-reanimated';

export function BotaoCarrinho() {
    return (
        <Popover className="">
            <Popover.Trigger asChild>
                <Button variant="ghost" size="sm" className="" isIconOnly>
                    <ShoppingCart color={"white"} />
                </Button>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Overlay className="bg-black/20" />
                <Popover.Content presentation="bottom-sheet">
                    <View className="flex flex-row gap-2 items-center">
                        <ShoppingCart />
                        <Popover.Description className="text-foreground font-semibold text-xl">
                            O seu carrinho
                        </Popover.Description>
                    </View>
                    <View className="pt-3.5 max-h-[450px]">
                        <ScrollShadow LinearGradientComponent={LinearGradient}>
                            <ScrollView>
                                <View className="flex dark:gap-1">

                                </View>
                            </ScrollView>
                        </ScrollShadow>
                    </View>
                    <Button size="sm">
                        <Button.Label>Efectuar pagamento</Button.Label>
                    </Button>
                </Popover.Content>
            </Popover.Portal>
        </Popover>
    )
}

export function BotaoUsuario() {
    const colorAccent = useThemeColor('accent');
    const colorForeground = useThemeColor('foreground')
    const router = useRouter();
    const { logout } = useAuth();
    const { user, loading } = useAuth();

    const handleLogout = async () => {
        await logout();
        router.replace('/(auth)/auth');
    };

    return (
        <Popover>
            <Popover.Trigger asChild>
                <Button variant="ghost" size="sm" className="" isIconOnly>
                    <UserRound color={"white"} />
                </Button>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Overlay className="bg-black/40" />
                <Popover.Content className="">
                    <View className="flex p-2 w-[250px]">
                        <Popover.Close />
                        <View className="flex items-center gap-2">
                            <Skeleton isLoading={loading} className="w-12 h-12 rounded-full" variant="pulse">
                                <Avatar alt="foto de perfil do usuario" color="default" size="lg">
                                    <Avatar.Fallback className="bg-success-hover/15">
                                    </Avatar.Fallback>
                                </Avatar>
                            </Skeleton>

                            <View className="flex items-center">
                                <Skeleton isLoading={loading} className="h-5 w-32 rounded-full mb-2" variant="pulse">
                                    <AppText className="font-semibold text-[16px] text-foreground ">{user?.username}</AppText>
                                </Skeleton>
                                <Skeleton isLoading={loading} className="h-5 w-44 rounded-full" variant="pulse">
                                    <AppText className="text-foreground font-medium ">{user?.email}</AppText>
                                </Skeleton>
                            </View>
                        </View>
                        <View className="gap-2 mt-5">
                            <Button size="sm" variant="tertiary" className="bg-cyan-500/10" isDisabled={loading}
                                onPress={() => {
                                    router.push("/(home)/(tabs)/perfil")
                                }}
                            >
                                <UserPen color={colorForeground} />
                                <Button.Label className="text-foreground">Ver Perfil</Button.Label>
                            </Button>
                            <Button size="sm" variant="tertiary" className="bg-cyan-500/10" isDisabled={loading}
                                onPress={() => {
                                    router.push("/(home)/(tabs)/perfil")
                                }}>
                                <Cog color={colorForeground} />
                                <Button.Label className="text-foreground">Configurações</Button.Label>
                            </Button>
                            <Button size="sm" variant="danger-soft" className="bg-danger/5" onPress={handleLogout} isDisabled={loading}>
                                <LogOut size={16} color={"red"} />
                                <Button.Label>
                                    Log Out
                                </Button.Label>
                            </Button>
                        </View>
                    </View>

                </Popover.Content>
            </Popover.Portal>
        </Popover>
    )
}

export default function Explorar() {
    const { currentTheme, setTheme, isLight } = useAppTheme();
    const colorForeground = useThemeColor('foreground');
    const accentColor = useThemeColor('accent');

    // Valores compartilhados para animação
    const scrollYPratos = useSharedValue(0);
    const scrollYRestaurantes = useSharedValue(0);

    const pageSize = 10;
    const SCROLL_THRESHOLD = 50;

    // ==================== REACT QUERY - PRATOS ====================
    const {
        data: pratosData,
        fetchNextPage: fetchNextPagePratos,
        hasNextPage: hasNextPagePratos,
        isFetchingNextPage: isFetchingNextPagePratos,
        isLoading: isLoadingPratos,
        refetch: refetchPratos,
        isRefetching: isRefetchingPratos,
    } = useInfiniteQuery({
        queryKey: ['pratos'],
        queryFn: ({ pageParam = 1 }) => buscarProdutosParaCardPaginado({
            pageSize,
            page: pageParam
        }),
        getNextPageParam: (lastPage, allPages) => {
            if (lastPage.length === 0 || lastPage.length < pageSize) {
                return undefined;
            }
            return allPages.length + 1;
        },
        initialPageParam: 1,
    });

    // ==================== REACT QUERY - RESTAURANTES ====================
    const {
        data: restaurantesData,
        fetchNextPage: fetchNextPageRestaurantes,
        hasNextPage: hasNextPageRestaurantes,
        isFetchingNextPage: isFetchingNextPageRestaurantes,
        isLoading: isLoadingRestaurantes,
        refetch: refetchRestaurantes,
        isRefetching: isRefetchingRestaurantes,
    } = useInfiniteQuery({
        queryKey: ['restaurantes'],
        queryFn: ({ pageParam = 1 }) => buscaCardRestaurantesPaginado({
            pageSize,
            page: pageParam
        }),
        getNextPageParam: (lastPage, allPages) => {
            if (!lastPage || lastPage.length === 0 || lastPage.length < pageSize) {
                return undefined;
            }
            return allPages.length + 1;
        },
        initialPageParam: 1,
    });

    // Flatten das páginas
    const pratos = pratosData?.pages.flat() ?? [];
    const restaurantes = restaurantesData?.pages.flat() ?? [];

    // ==================== ANIMAÇÃO ====================
    const scrollHandlerPratos = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollYPratos.value = event.contentOffset.y;
        },
    });

    const scrollHandlerRestaurantes = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollYRestaurantes.value = event.contentOffset.y;
        },
    });

    const headerAnimatedStyle = useAnimatedStyle(() => {
        const maxScroll = Math.max(scrollYPratos.value, scrollYRestaurantes.value);

        const height = interpolate(
            maxScroll,
            [0, SCROLL_THRESHOLD],
            [60, 0],
            Extrapolate.CLAMP
        );

        const opacity = interpolate(
            maxScroll,
            [0, SCROLL_THRESHOLD],
            [1, 0],
            Extrapolate.CLAMP
        );

        return {
            height: withTiming(height, { duration: 200 }),
            opacity: withTiming(opacity, { duration: 200 }),
            overflow: 'hidden',
        };
    });

    const bannersAnimatedStyle = useAnimatedStyle(() => {
        const maxScroll = Math.max(scrollYPratos.value, scrollYRestaurantes.value);

        const height = interpolate(
            maxScroll,
            [0, SCROLL_THRESHOLD],
            [200, 0],
            Extrapolate.CLAMP
        );

        const opacity = interpolate(
            maxScroll,
            [0, SCROLL_THRESHOLD],
            [1, 0],
            Extrapolate.CLAMP
        );

        return {
            height: withTiming(height, { duration: 200 }),
            opacity: withTiming(opacity, { duration: 200 }),
            overflow: 'hidden',
        };
    });

    // ==================== HANDLERS ====================
    const isCloseToBottom = useCallback(
        ({ layoutMeasurement, contentOffset, contentSize }) => {
            const paddingToBottom = 100;
            return (
                layoutMeasurement.height + contentOffset.y >=
                contentSize.height - paddingToBottom
            );
        },
        []
    );

    const handleScrollEndPratos = (event: any) => {
        if (isCloseToBottom(event.nativeEvent) && hasNextPagePratos && !isFetchingNextPagePratos) {
            console.log("Chegou ao fim dos pratos, carregando mais...");
            fetchNextPagePratos();
        }
    };

    const handleScrollEndRestaurantes = (event: any) => {
        if (isCloseToBottom(event.nativeEvent) && hasNextPageRestaurantes && !isFetchingNextPageRestaurantes) {
            console.log("Chegou ao fim dos restaurantes, carregando mais...");
            fetchNextPageRestaurantes();
        }
    };

    const onRefreshPratos = async () => {
        scrollYPratos.value = withTiming(0);
        await refetchPratos();
        
        if (Platform.OS === 'ios') {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
    };

    const onRefreshRestaurantes = async () => {
        scrollYRestaurantes.value = withTiming(0);
        await refetchRestaurantes();
        
        if (Platform.OS === 'ios') {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
    };

    const banners: BannersProps[] = [
        {
            documentId: '1',
            imagem: require('@/assets/images/barner1.jpg'),
            restauranteId: 'rest-123',
            restauranteLogo: require('@/assets/images/logo1.jpg'),
        },
        {
            documentId: '2',
            imagem: require('@/assets/images/barner2.jpg'),
            restauranteId: 'rest-456',
            restauranteLogo: require('@/assets/images/logo2.jpg'),
        },
        {
            documentId: '3',
            imagem: require('@/assets/images/barner3.jpg'),
        },
    ];

    return (
        <View className="flex-1 flex bg-background pt-8">
            <View className="flex gap-2 bg-orange-600 dark:bg-background p-2" style={{
                borderBottomLeftRadius: 30,
                borderBottomRightRadius: 30,
            }}>
                <TextField>
                    <Animated.View style={headerAnimatedStyle}>
                        <View className="flex flex-row justify-between items-center">
                            <TextField.Label className="text-3xl text-white font-titulo">Explorar</TextField.Label>
                            <View className="flex flex-row items-center">
                                <ThemeTogglePersonalisado />
                                <BotaoCarrinho />
                                <BotaoUsuario />
                            </View>
                        </View>
                    </Animated.View>

                    <View className="flex flex-row items-center w-full">
                        <Search color={colorForeground} style={{ position: "absolute", zIndex: 10, left: 10 }} />
                        <TextField.Input placeholder="Buscar pratos" className="pl-10 flex-1">
                        </TextField.Input>
                    </View>
                </TextField>

                <Animated.View style={bannersAnimatedStyle} className="justify-center p-2">
                    <BannerCarousel banners={banners} />
                </Animated.View>
            </View>

            <View className="flex-1">
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    snapToAlignment="start"
                    decelerationRate="fast"
                    snapToInterval={Dimensions.get('window').width}
                    contentContainerStyle={{ paddingHorizontal: 14 }}
                >
                    {/* ==================== SEÇÃO DE PRATOS ==================== */}
                    <View style={{
                        width: Dimensions.get('window').width - 50,
                    }}>
                        <AppText className="cabecalho-grafite py-6">Comidas</AppText>
                        <ScrollShadow LinearGradientComponent={LinearGradient}>
                            <Animated.ScrollView
                                showsVerticalScrollIndicator={false}
                                onScroll={scrollHandlerPratos}
                                onMomentumScrollEnd={handleScrollEndPratos}
                                scrollEventThrottle={16}
                                refreshControl={
                                    <RefreshControl
                                        refreshing={isRefetchingPratos}
                                        onRefresh={onRefreshPratos}
                                        tintColor={accentColor}
                                        colors={[accentColor]}
                                        title="Atualizando pratos..."
                                        titleColor={colorForeground}
                                    />
                                }
                            >
                                <View className="flex flex-row flex-wrap justify-center gap-2 mb-4">
                                    {isLoadingPratos ? (
                                        <>
                                            <CardComidasSkeleton />
                                            <CardComidasSkeleton />
                                            <CardComidasSkeleton />
                                            <CardComidasSkeleton />
                                        </>
                                    ) : (
                                        pratos.map((prato) => (
                                            <CardComidas
                                                key={prato.documentId}
                                                documentId={prato.documentId}
                                                nome={prato.nome}
                                                preco={prato.preco}
                                                rating={prato.rating}
                                                imagem={prato.imagem}
                                                restauranteId={prato.restauranteId}
                                                onAdicionar={() => {
                                                    console.log("Adicionou:", prato.nome)
                                                }}
                                                onPress={() => {
                                                    router.push(`/(home)/pratoDetalhes/${prato.documentId}`)
                                                }}
                                            />
                                        ))
                                    )}
                                </View>

                                {isFetchingNextPagePratos && (
                                    <View className="py-4 items-center">
                                        <View className="flex flex-row flex-wrap justify-center gap-2 mb-4">
                                            <CardComidasSkeleton />
                                            <CardComidasSkeleton />
                                            <CardComidasSkeleton />
                                            <CardComidasSkeleton />
                                        </View>
                                        <ActivityIndicator size="large" color={accentColor} />
                                        <AppText className="text-foreground/50 mt-2">
                                            Carregando mais pratos...
                                        </AppText>
                                    </View>
                                )}

                                {!hasNextPagePratos && pratos.length > 0 && (
                                    <View className="py-6 items-center mb-10">
                                        <Image source={require("@/assets/images/caixa-vazia.png")} style={{ width: 150, height: 150 }} />
                                        <AppText className="text-foreground font-semibold text-lg">Chegou ao fim dos produtos</AppText>
                                    </View>
                                )}

                                {!isLoadingPratos && pratos.length === 0 && (
                                    <View className="py-10 items-center">
                                        <Image source={require("@/assets/images/caixa-vazia.png")} style={{ width: 150, height: 150 }} />
                                        <AppText className="text-foreground/50 text-center">
                                            Nenhum prato encontrado
                                        </AppText>
                                    </View>
                                )}
                                <View className="my-10" />
                            </Animated.ScrollView>
                        </ScrollShadow>
                    </View>

                    {/* ==================== SEÇÃO DE RESTAURANTES ==================== */}
                    <View style={{
                        width: Dimensions.get('window').width - 30,
                    }}>
                        <AppText className="cabecalho-grafite py-6">Restaurantes</AppText>
                        <ScrollShadow LinearGradientComponent={LinearGradient}>
                            <Animated.ScrollView
                                showsVerticalScrollIndicator={false}
                                onScroll={scrollHandlerRestaurantes}
                                onMomentumScrollEnd={handleScrollEndRestaurantes}
                                scrollEventThrottle={16}
                                refreshControl={
                                    <RefreshControl
                                        refreshing={isRefetchingRestaurantes}
                                        onRefresh={onRefreshRestaurantes}
                                        tintColor={accentColor}
                                        colors={[accentColor]}
                                        title="Atualizando restaurantes..."
                                        titleColor={colorForeground}
                                    />
                                }
                            >
                                <View className="flex flex-row flex-wrap justify-center gap-2">
                                    {isLoadingRestaurantes ? (
                                        <>
                                            <CardRestauranteSkeleton />
                                            <CardRestauranteSkeleton />
                                            <CardRestauranteSkeleton />
                                            <CardRestauranteSkeleton />
                                        </>
                                    ) : (
                                        restaurantes.map((restaurante) => (
                                            <CardRestaurante
                                                key={restaurante.documentId}
                                                documentId={restaurante.documentId}
                                                nome={restaurante.nome}
                                                slogan={restaurante.slogan}
                                                localizacao={restaurante.localizacao}
                                                rating={restaurante.rating}
                                                logotipo={restaurante.logotipo}
                                                onPress={() => {
                                                    router.push(`/(home)/detalhesRestaurante.txs/${restaurante.documentId}`)
                                                    console.log("Pressionou restaurante:", restaurante.documentId)
                                                }}
                                            />
                                        ))
                                    )}
                                </View>

                                {isFetchingNextPageRestaurantes && (
                                    <View className="py-4 items-center">
                                        <View className="flex flex-row flex-wrap justify-center gap-2 mb-4">
                                            <CardRestauranteSkeleton />
                                            <CardRestauranteSkeleton />
                                            <CardRestauranteSkeleton />
                                            <CardRestauranteSkeleton />
                                        </View>
                                        <ActivityIndicator size="large" color={accentColor} />
                                        <AppText className="text-foreground/50 mt-2">
                                            Carregando mais restaurantes...
                                        </AppText>
                                    </View>
                                )}

                                {!hasNextPageRestaurantes && restaurantes.length > 0 && (
                                    <View className="py-6 items-center mb-10">
                                        <Image source={require("@/assets/images/caixa-vazia.png")} style={{ width: 150, height: 150 }} />
                                        <AppText className="text-foreground font-semibold text-lg">Chegou ao fim dos restaurantes</AppText>
                                    </View>
                                )}

                                {!isLoadingRestaurantes && restaurantes.length === 0 && (
                                    <View className="py-10 items-center">
                                        <Image source={require("@/assets/images/caixa-vazia.png")} style={{ width: 150, height: 150 }} />
                                        <AppText className="text-foreground/50 text-center">
                                            Nenhum restaurante encontrado
                                        </AppText>
                                    </View>
                                )}
                                <View className="my-10" />
                            </Animated.ScrollView>
                        </ScrollShadow>
                    </View>
                </ScrollView>
            </View>
        </View>
    )
}