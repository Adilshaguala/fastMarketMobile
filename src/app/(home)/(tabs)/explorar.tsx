import { AppText } from "@/src/components/app-text";
import BannerCarousel from "@/src/components/barner";
import CardComidas from "@/src/components/CardComidas";
import CardComidasSkeleton from "@/src/components/cardComidasSkeleton";
import CardRestaurante from "@/src/components/CardRestaurante";
import CardRestauranteSkeleton from "@/src/components/CardRestauranteSkeleton";
import { BannersProps, PedidoProps } from "@/src/components/Props";
import { ThemeTogglePersonalisado } from "@/src/components/theme-toggle-personalisado";
import { useAuth } from "@/src/config/AuthContext";
import { useSettings } from "@/src/contexts/app-settings-context";
import {
    buscaCardRestaurantesPaginado,
    buscarHistoricoPedidos,
    buscarPedidosSubmetidosAtivos,
    buscarProdutosParaCardPaginado
} from "@/src/config/confStrapi";
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from "expo-linear-gradient";
import { router, useRouter } from "expo-router";
import { Avatar, Button, Chip, Popover, PressableFeedback, ScrollShadow, Skeleton, TextField, useThemeColor } from "heroui-native";
import { AlertTriangle, Cog, Flame, LogOut, Search, ShoppingCart, Star, Tag, TrendingUp, UserRound, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Dimensions, Image, Platform, RefreshControl, ScrollView, View } from "react-native";
import Animated, {
    Extrapolate,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withTiming
} from 'react-native-reanimated';

type FilterKey = 'none' | 'categoria' | 'rapida' | 'preco' | 'alta' | 'popular';

type FilterOption = {
    key: Exclude<FilterKey, 'none'>;
    label: string;
    icon: any;
    categoryName?: string;
};

const FOOD_FILTERS: FilterOption[] = [
    { key: 'rapida', label: 'Comida rápida', icon: Flame },
    { key: 'preco', label: 'Preço baixo', icon: Tag },
    { key: 'alta', label: 'Em alta', icon: TrendingUp },
    { key: 'popular', label: 'Populares', icon: Star },
    { key: 'categoria', label: 'Salgados', icon: Tag, categoryName: 'salgados' },
];

const normalizeText = (value: string) =>
    value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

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
                        <Button.Label>Efetuar pagamento</Button.Label>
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
                                <Avatar alt="foto de perfil do usuário" color="default" size="lg">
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
    const { user } = useAuth();
    const { settings } = useSettings();
    const colorForeground = useThemeColor('foreground');
    const accentColor = useThemeColor('accent');

    // Valores compartilhados para animação
    const scrollYGlobal = useSharedValue(0);
    const scrollYPratos = useSharedValue(0);
    const scrollYRestaurantes = useSharedValue(0);

    const pageSize = 10;
    const SCROLL_THRESHOLD = 50;
    const PRATOS_CACHE_KEY = '@cache_pratos_cards_v1';
    const RESTAURANTES_CACHE_KEY = '@cache_restaurantes_cards_v1';

    const [cachedPratos, setCachedPratos] = useState<any[]>([]);
    const [cachedRestaurantes, setCachedRestaurantes] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState<FilterKey>('none');
    const [globalViewportHeight, setGlobalViewportHeight] = useState(0);
    const [topPanelsHeight, setTopPanelsHeight] = useState(0);
    const [globalOffsetY, setGlobalOffsetY] = useState(0);
    const [activeSectionIndex, setActiveSectionIndex] = useState(0);
    const [pratosOffsetY, setPratosOffsetY] = useState(0);
    const [restaurantesOffsetY, setRestaurantesOffsetY] = useState(0);

    useEffect(() => {
        let isMounted = true;
        (async () => {
            try {
                const [pratosRaw, restaurantesRaw] = await Promise.all([
                    AsyncStorage.getItem(PRATOS_CACHE_KEY),
                    AsyncStorage.getItem(RESTAURANTES_CACHE_KEY),
                ]);

                if (isMounted && pratosRaw) {
                    setCachedPratos(JSON.parse(pratosRaw));
                }
                if (isMounted && restaurantesRaw) {
                    setCachedRestaurantes(JSON.parse(restaurantesRaw));
                }
            } catch {
                // cache é opcional, ignora falhas de leitura
            } finally {
                // cache é opcional, não bloqueia a UI
            }
        })();

        return () => {
            isMounted = false;
        };
    }, []);

    // ==================== REACT QUERY - PRATOS ====================
    const {
        data: pratosData,
        fetchNextPage: fetchNextPagePratos,
        hasNextPage: hasNextPagePratos,
        isFetchingNextPage: isFetchingNextPagePratos,
        isLoading: isLoadingPratos,
        refetch: refetchPratos,
        isRefetching: isRefetchingPratos,
        error: errorPratos,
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
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 30,
        retry: 1,
        refetchOnMount: false,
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
        error: errorRestaurantes,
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
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 30,
        retry: 1,
        refetchOnMount: false,
    });

    const { data: pedidosSubmetidosUsuario = [] } = useQuery({
        queryKey: ['pedidosSubmetidosUsuario', user?.id, settings.saveOrderHistory],
        queryFn: async (): Promise<PedidoProps[]> => {
            if (!user?.id) return [];

            const [historico, pedidosAtivos] = await Promise.all([
                settings.saveOrderHistory
                    ? buscarHistoricoPedidos(String(user.id))
                    : Promise.resolve([] as PedidoProps[]),
                buscarPedidosSubmetidosAtivos(String(user.id)),
            ]);

            return [...historico, ...pedidosAtivos];
        },
        enabled: Boolean(user?.id),
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 30,
        retry: 1,
        refetchOnMount: false,
    });

    useEffect(() => {
        const flat = pratosData?.pages.flat().filter(Boolean) ?? [];
        if (flat.length > 0) {
            setCachedPratos(flat);
            void AsyncStorage.setItem(PRATOS_CACHE_KEY, JSON.stringify(flat));
        }
    }, [pratosData]);

    useEffect(() => {
        const flat = restaurantesData?.pages.flat().filter(Boolean) ?? [];
        if (flat.length > 0) {
            setCachedRestaurantes(flat);
            void AsyncStorage.setItem(RESTAURANTES_CACHE_KEY, JSON.stringify(flat));
        }
    }, [restaurantesData]);

    // Flatten das páginas
    const pratos = (pratosData?.pages.flat() ?? []).filter(Boolean);
    const restaurantes = (restaurantesData?.pages.flat() ?? []).filter(Boolean);
    const pratosParaMostrar = pratos.length > 0 ? pratos : cachedPratos;
    const restaurantesParaMostrar = restaurantes.length > 0 ? restaurantes : cachedRestaurantes;

    const searchNormalized = normalizeText(searchTerm);
    const hasSearch = searchNormalized.length > 0;
    const hasTypedSearch = searchTerm.length > 0;

    const filteredRestaurantes = useMemo(() => {
        if (!hasSearch) return restaurantesParaMostrar;
        return restaurantesParaMostrar.filter((restaurante: any) =>
            normalizeText(restaurante?.nome ?? '').includes(searchNormalized) ||
            normalizeText(restaurante?.slogan ?? '').includes(searchNormalized) ||
            normalizeText(restaurante?.localizacao ?? '').includes(searchNormalized)
        );
    }, [hasSearch, restaurantesParaMostrar, searchNormalized]);

    const filteredPratosBySearch = useMemo(() => {
        if (!hasSearch) return pratosParaMostrar;
        return pratosParaMostrar.filter((prato: any) =>
            normalizeText(prato?.nome ?? '').includes(searchNormalized)
        );
    }, [hasSearch, pratosParaMostrar, searchNormalized]);

    const pratosComFiltro = useMemo(() => {
        const base = [...filteredPratosBySearch];
        if (activeFilter === 'none') return base;

        if (activeFilter === 'categoria') {
            const option = FOOD_FILTERS.find((filter) => filter.key === 'categoria');
            const categoryName = normalizeText(option?.categoryName ?? '');
            return base.filter((prato: any) =>
                (prato?.categorias ?? []).some((categoria: any) =>
                    normalizeText(categoria?.nome ?? '') === categoryName
                )
            );
        }

        const score = (prato: any) => {
            if (activeFilter === 'rapida') {
                const tempo = typeof prato?.tempoEntrega === 'number' ? prato.tempoEntrega : 999;
                return tempo <= 20 ? 1 : 0;
            }
            if (activeFilter === 'preco') {
                return typeof prato?.preco === 'number' && prato.preco <= 250 ? 1 : 0;
            }
            if (activeFilter === 'alta') {
                return typeof prato?.rating === 'number' && prato.rating >= 4 ? 1 : 0;
            }
            if (activeFilter === 'popular') {
                const likes = Array.isArray(prato?.user_likes) ? prato.user_likes.length : 0;
                return likes > 0 ? 1 : 0;
            }
            return 0;
        };

        return base.sort((a: any, b: any) => {
            const diff = score(b) - score(a);
            if (diff !== 0) return diff;
            return (b?.rating ?? 0) - (a?.rating ?? 0);
        });
    }, [activeFilter, filteredPratosBySearch]);

    const userIdentity = useMemo(() => {
        return {
            id: user?.id ? String(user.id) : null,
            documentId: user?.documentId ? String(user.documentId) : null,
        };
    }, [user?.documentId, user?.id]);

    const isLikedByCurrentUser = useCallback(
        (likes: any[] | undefined) => {
            if (!Array.isArray(likes) || likes.length === 0) return false;
            return likes.some((like: any) => {
                const likeId = like?.id ? String(like.id) : null;
                const likeDocumentId = like?.documentId ? String(like.documentId) : null;
                return (
                    (userIdentity.id && likeId === userIdentity.id) ||
                    (userIdentity.documentId && likeDocumentId === userIdentity.documentId)
                );
            });
        },
        [userIdentity.documentId, userIdentity.id]
    );

    const restaurantesFavoritos = useMemo(
        () => restaurantesParaMostrar.filter((restaurante: any) =>
            isLikedByCurrentUser(restaurante?.user_likes ?? restaurante?.users_like)
        ),
        [isLikedByCurrentUser, restaurantesParaMostrar]
    );

    const pratosPedidosAlgumaVez = useMemo(() => {
        const pratosPorId = new Map<string, any>();

        pedidosSubmetidosUsuario.forEach((pedido) => {
            const restauranteId = pedido?.restaurante?.documentId;

            (pedido?.itens ?? []).forEach((item) => {
                const prato = item?.prato;
                const pratoId = prato?.documentId;
                if (!pratoId || pratosPorId.has(pratoId)) return;

                pratosPorId.set(pratoId, {
                    ...prato,
                    documentId: pratoId,
                    restauranteId,
                });
            });
        });

        return Array.from(pratosPorId.values());
    }, [pedidosSubmetidosUsuario]);

    const comidasFavoritas = useMemo(() => {
        const comidasPorId = new Map<string, any>();

        pratosParaMostrar
            .filter((prato: any) => prato?.documentId)
            .forEach((prato: any) => {
                if (isLikedByCurrentUser(prato?.user_likes ?? prato?.users_like)) {
                    comidasPorId.set(prato.documentId, prato);
                }
            });

        pratosPedidosAlgumaVez.forEach((prato: any) => {
            const pratoId = prato?.documentId;
            if (!pratoId || comidasPorId.has(pratoId)) return;
            comidasPorId.set(pratoId, prato);
        });

        return Array.from(comidasPorId.values());
    }, [isLikedByCurrentUser, pratosParaMostrar, pratosPedidosAlgumaVez]);

    const restaurantesBuscaValidos = useMemo(
        () => filteredRestaurantes.filter((restaurante: any) => restaurante?.documentId),
        [filteredRestaurantes]
    );

    const pratosBuscaValidos = useMemo(
        () => filteredPratosBySearch.filter((prato: any) => prato?.documentId),
        [filteredPratosBySearch]
    );

    const hasRestaurantSearchResults = restaurantesBuscaValidos.length > 0;
    const hasFoodSearchResults = pratosBuscaValidos.length > 0;
    const hasAnySearchResults = hasRestaurantSearchResults || hasFoodSearchResults;
    const hasFavoriteRestaurants = restaurantesFavoritos.length > 0;
    const hasFavoriteFoods = comidasFavoritas.length > 0;
    const hasTopPanels = hasSearch || hasFavoriteRestaurants || hasFavoriteFoods;
    const lockThreshold = hasTopPanels ? Math.max(topPanelsHeight - 4, 0) : 0;
    const globalReachedMainSection = !hasTopPanels || globalOffsetY >= lockThreshold;
    const activeInnerOffset = activeSectionIndex === 0 ? pratosOffsetY : restaurantesOffsetY;
    const activeInnerAtTop = activeInnerOffset <= 2;
    const shouldEnableGlobalScroll = !globalReachedMainSection || activeInnerAtTop;
    const shouldEnableInnerScroll = globalReachedMainSection;

    // ==================== ANIMAÇÃO ====================
    const handleGlobalScroll = useCallback((event: any) => {
        const y = Math.max(0, event.nativeEvent.contentOffset.y);
        scrollYGlobal.value = y;
        setGlobalOffsetY((prev) => (Math.abs(prev - y) > 2 ? y : prev));
    }, [scrollYGlobal]);

    const handlePratosScroll = useCallback((event: any) => {
        const y = Math.max(0, event.nativeEvent.contentOffset.y);
        scrollYPratos.value = y;
        setPratosOffsetY((prev) => (Math.abs(prev - y) > 2 ? y : prev));
    }, [scrollYPratos]);

    const handleRestaurantesScroll = useCallback((event: any) => {
        const y = Math.max(0, event.nativeEvent.contentOffset.y);
        scrollYRestaurantes.value = y;
        setRestaurantesOffsetY((prev) => (Math.abs(prev - y) > 2 ? y : prev));
    }, [scrollYRestaurantes]);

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
        const maxScroll = Math.max(
            scrollYGlobal.value,
            scrollYPratos.value,
            scrollYRestaurantes.value
        );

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
        ({ layoutMeasurement, contentOffset, contentSize }: {
            layoutMeasurement: { height: number };
            contentOffset: { y: number };
            contentSize: { height: number };
        }) => {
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

    const onRefreshGlobal = async () => {
        scrollYGlobal.value = withTiming(0);
        scrollYPratos.value = withTiming(0);
        scrollYRestaurantes.value = withTiming(0);

        await Promise.all([refetchPratos(), refetchRestaurantes()]);

        if (Platform.OS === 'ios') {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
    };

    const handleSectionMomentumEnd = useCallback((event: any) => {
        const pageWidth = Dimensions.get('window').width;
        const offsetX = event.nativeEvent.contentOffset.x;
        const nextIndex = Math.round(offsetX / pageWidth);
        setActiveSectionIndex(nextIndex <= 0 ? 0 : 1);
    }, []);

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
                    <Animated.View>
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
                        <TextField.Input
                            placeholder="Buscar pratos e restaurantes"
                            className="pl-10 flex-1"
                            value={searchTerm}
                            onChangeText={setSearchTerm}
                        />
                        {hasTypedSearch && (
                            <Button
                                isIconOnly
                                size="sm"
                                variant="tertiary"
                                className="ml-1"
                                onPress={() => setSearchTerm('')}
                            >
                                <X color={colorForeground} />
                            </Button>
                        )}
                    </View>
                </TextField>

                {!hasSearch && (
                    <Animated.View style={bannersAnimatedStyle} className="justify-center p-2 pb-0">
                        <BannerCarousel banners={banners} />
                    </Animated.View>
                )}
            </View>
            <View
                className="flex-1"
                onLayout={(event) => {
                    const nextHeight = event.nativeEvent.layout.height;
                    if (Math.abs(nextHeight - globalViewportHeight) > 1) {
                        setGlobalViewportHeight(nextHeight);
                    }
                }}
            >
                <Animated.ScrollView
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                    onScroll={handleGlobalScroll}
                    scrollEventThrottle={16}
                    scrollEnabled={shouldEnableGlobalScroll}
                    refreshControl={
                        <RefreshControl
                            refreshing={isRefetchingPratos || isRefetchingRestaurantes}
                            onRefresh={onRefreshGlobal}
                            tintColor={accentColor}
                            colors={[accentColor]}
                            title="Atualizando explorar..."
                            titleColor={colorForeground}
                        />
                    }
                    contentContainerStyle={{ paddingBottom: 8 }}
                >
                    <View
                        onLayout={(event) => {
                            const nextHeight = event.nativeEvent.layout.height;
                            setTopPanelsHeight((prev) => (Math.abs(prev - nextHeight) > 1 ? nextHeight : prev));
                        }}
                    >
                    {hasSearch && (
                            <View className="px-3 py-2 gap-3">
                                {hasRestaurantSearchResults && (
                                    <View>
                                        <AppText className="font-semibold text-foreground mb-2">
                                            Restaurantes encontrados
                                        </AppText>
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                            <View className="flex-row gap-2">
                                                {restaurantesBuscaValidos.slice(0, 6).map((restaurante: any) => (
                                                    <CardRestaurante
                                                        key={`search-rest-${restaurante.documentId}`}
                                                        documentId={restaurante.documentId}
                                                        nome={restaurante.nome}
                                                        slogan={restaurante.slogan}
                                                        localizacao={restaurante.localizacao}
                                                        rating={restaurante.rating}
                                                        logotipo={restaurante.logotipo}
                                                        onPress={() => {
                                                            router.push(`/(home)/detalhesRestaurante.txs/${restaurante.documentId}`);
                                                        }}
                                                    />
                                                ))}
                                            </View>
                                        </ScrollView>
                                    </View>
                                )}
                                {hasFoodSearchResults && (
                                    <View>
                                        <AppText className="font-semibold text-foreground mb-2">
                                            Pratos encontrados
                                        </AppText>
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                            <View className="flex-row gap-2">
                                                {pratosBuscaValidos.slice(0, 8).map((prato: any) => (
                                                    <CardComidas
                                                        key={`search-food-${prato.documentId}`}
                                                        documentId={prato.documentId}
                                                        nome={prato.nome}
                                                        preco={prato.preco}
                                                        rating={prato.rating}
                                                        imagem={prato.imagem}
                                                        restauranteId={prato.restauranteId}
                                                        onPress={() => {
                                                            router.push(`/(home)/pratoDetalhes/${prato.documentId}`);
                                                        }}
                                                    />
                                                ))}
                                            </View>
                                        </ScrollView>
                                    </View>
                                )}
                                {!hasAnySearchResults && (
                                    <View className="py-6 items-center">
                                        <AppText className="text-foreground/60 text-center">
                                            Nenhum resultado para sua pesquisa.
                                        </AppText>
                                    </View>
                                )}
                            </View>
                        )}

                        {hasFavoriteRestaurants && (
                            <View className="px-2">
                                <AppText className="font-titulo text-xl text-foreground mb-1">Os seus restaurantes favoritos</AppText>
                                <ScrollShadow LinearGradientComponent={LinearGradient} orientation="horizontal">
                                    <ScrollView showsHorizontalScrollIndicator={false} horizontal>
                                        <View className="flex-row gap-3 py-1 px-1">
                                            {restaurantesFavoritos.slice(0, 12).map((restaurante: any) => (
                                                <PressableFeedback
                                                    key={`fav-rest-${restaurante.documentId}`}
                                                    className="p-0"
                                                    onPress={() => {
                                                        router.push(`/(home)/detalhesRestaurante.txs/${restaurante.documentId}`);
                                                    }}
                                                >
                                                    <View className="items-center gap-1">
                                                        <Avatar alt={restaurante.nome} size="lg">
                                                            <Avatar.Image
                                                                source={
                                                                    restaurante?.logotipo
                                                                        ? { uri: restaurante.logotipo }
                                                                        : require('@/assets/images/restaurante.png')
                                                                }
                                                            />
                                                            <Avatar.Fallback>
                                                                {restaurante?.nome?.charAt(0) || 'R'}
                                                            </Avatar.Fallback>
                                                        </Avatar>
                                                        <AppText className="text-xs text-foreground max-w-[70px]" numberOfLines={1}>
                                                            {restaurante.nome}
                                                        </AppText>
                                                    </View>
                                                </PressableFeedback>
                                            ))}
                                        </View>
                                    </ScrollView>
                                </ScrollShadow>
                            </View>
                        )}

                        {hasFavoriteFoods && (
                            <View className="px-2 mb-2">
                                <AppText className="font-titulo text-xl text-foreground mb-1">As suas comidas favoritas</AppText>
                                <ScrollShadow LinearGradientComponent={LinearGradient} orientation="horizontal">
                                    <ScrollView showsHorizontalScrollIndicator={false} horizontal>
                                        <View className="flex-row gap-2">
                                            {comidasFavoritas.slice(0, 12).map((prato: any) => (
                                                <CardComidas
                                                    key={`fav-food-${prato.documentId}`}
                                                    documentId={prato.documentId}
                                                    nome={prato.nome}
                                                    preco={prato.preco}
                                                    rating={prato.rating}
                                                    imagem={prato.imagem}
                                                    restauranteId={prato.restauranteId}
                                                    onPress={() => {
                                                        router.push(`/(home)/pratoDetalhes/${prato.documentId}`);
                                                    }}
                                                />
                                            ))}
                                        </View>
                                    </ScrollView>
                                </ScrollShadow>
                            </View>
                        )}
                    </View>
                    <View
                        style={
                            globalViewportHeight > 0
                                ? { height: globalViewportHeight }
                                : { minHeight: Dimensions.get('window').height * 0.55 }
                        }
                    >
                        <ScrollShadow LinearGradientComponent={LinearGradient} orientation="horizontal">
                <ScrollView showsHorizontalScrollIndicator={false} horizontal contentContainerStyle={{ paddingRight: 10 }}>
                    <View className="flex-row gap-2 py-2 dark:pt-0">
                        {FOOD_FILTERS.map((filter) => {
                            const isSelected = activeFilter === filter.key;
                            const Icon = filter.icon;
                            return (
                                <Chip
                                    key={filter.key}
                                    variant={isSelected ? 'primary' : 'soft'}
                                    color={isSelected ? 'accent' : 'default'}
                                    onPress={() => {
                                        setActiveFilter((prev) =>
                                            prev === filter.key ? 'none' : filter.key
                                        );
                                    }}
                                    className={isSelected ? 'bg-accent/20' : ''}
                                >
                                    <View className="flex-row items-center gap-1">
                                        <Icon size={14} color={isSelected ? accentColor : colorForeground} />
                                        <Chip.Label className={isSelected ? 'text-accent font-semibold' : 'text-foreground'}>
                                            {filter.label}
                                        </Chip.Label>
                                        {isSelected && <X size={12} color={accentColor} />}
                                    </View>
                                </Chip>
                            );
                        })}
                    </View>
                </ScrollView>
            </ScrollShadow>

            <View className="flex-1">
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    snapToAlignment="start"
                    decelerationRate="fast"
                    snapToInterval={Dimensions.get('window').width}
                    onMomentumScrollEnd={handleSectionMomentumEnd}
                    contentContainerStyle={{ paddingHorizontal: 14 }}
                >
                    {/* ==================== SEÇÃO DE PRATOS ==================== */}
                    <View style={{
                        width: Dimensions.get('window').width - 50,
                    }}>
                        <AppText className="cabecalho-grafite py-2">Comidas</AppText>


                        <ScrollShadow LinearGradientComponent={LinearGradient}>
                            <Animated.ScrollView
                                showsVerticalScrollIndicator={false}
                                nestedScrollEnabled
                                bounces={false}
                                onScroll={handlePratosScroll}
                                onMomentumScrollEnd={handleScrollEndPratos}
                                scrollEventThrottle={16}
                                scrollEnabled={shouldEnableInnerScroll}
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
                                    {isLoadingPratos && pratosComFiltro.length === 0 ? (
                                        <>
                                            <CardComidasSkeleton />
                                            <CardComidasSkeleton />
                                            <CardComidasSkeleton />
                                            <CardComidasSkeleton />
                                        </>
                                    ) : (
                                        pratosComFiltro
                                            .filter((prato: any) => prato?.documentId)
                                            .map((prato) => (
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

                                {!isLoadingPratos && pratosComFiltro.length === 0 && (
                                    <View className="py-10 items-center gap-2">
                                        {errorPratos ? (
                                            <>
                                                <AlertTriangle size={36} color={accentColor} />
                                                <AppText className="text-foreground/70 text-center">
                                                    Erro ao carregar pratos. Verifique a conexão.
                                                </AppText>
                                            </>
                                        ) : (
                                            <>
                                                <Image source={require("@/assets/images/caixa-vazia.png")} style={{ width: 150, height: 150 }} />
                                                <AppText className="text-foreground/50 text-center">
                                                    Nenhum prato encontrado
                                                </AppText>
                                            </>
                                        )}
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
                                nestedScrollEnabled
                                bounces={false}
                                onScroll={handleRestaurantesScroll}
                                onMomentumScrollEnd={handleScrollEndRestaurantes}
                                scrollEventThrottle={16}
                                scrollEnabled={shouldEnableInnerScroll}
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
                                    {isLoadingRestaurantes && restaurantesParaMostrar.length === 0 ? (
                                        <>
                                            <CardRestauranteSkeleton />
                                            <CardRestauranteSkeleton />
                                            <CardRestauranteSkeleton />
                                            <CardRestauranteSkeleton />
                                        </>
                                    ) : (
                                        restaurantesParaMostrar
                                            .filter((restaurante: any) => restaurante?.documentId)
                                            .map((restaurante) => (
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

                                {!isLoadingRestaurantes && restaurantesParaMostrar.length === 0 && (
                                    <View className="py-10 items-center gap-2">
                                        {errorRestaurantes ? (
                                            <>
                                                <AlertTriangle size={36} color={accentColor} />
                                                <AppText className="text-foreground/70 text-center">
                                                    Erro ao carregar restaurantes. Verifique a conexão.
                                                </AppText>
                                            </>
                                        ) : (
                                            <>
                                                <Image source={require("@/assets/images/caixa-vazia.png")} style={{ width: 150, height: 150 }} />
                                                <AppText className="text-foreground/50 text-center">
                                                    Nenhum restaurante encontrado
                                                </AppText>
                                            </>
                                        )}
                                    </View>
                                )}
                                <View className="my-10" />
                            </Animated.ScrollView>
                        </ScrollShadow>
                    </View>
                </ScrollView>
                        </View>
                    </View>
                </Animated.ScrollView>
            </View>
        </View>
    )
}
