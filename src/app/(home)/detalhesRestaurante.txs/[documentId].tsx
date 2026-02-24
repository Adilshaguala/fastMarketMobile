import CardComidas from '@/src/components/CardComidas';
import { BannersProps, Cardapio, RestauranteProps } from '@/src/components/Props';
import { AppText } from '@/src/components/app-text';
import BannerCarousel from '@/src/components/barner';
import StarRating from '@/src/components/starRating';
import { ThemeToggle } from '@/src/components/theme-toggle';
import {
    alternarLikeRestaurante,
    buscarCardapiosPorRestauranteId,
    buscarRestaurantePorId,
    getCachedRestaurante,
    isLikedByUser
} from '@/src/config/confStrapi';
import { useColors } from '@/src/func/cores';
import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
    Avatar,
    Button,
    colorKit,
    Spinner,
    Skeleton,
    ScrollShadow,
    useThemeColor
} from 'heroui-native';
import { AtSign, ChevronUp, HandPlatter, Heart, Home, MapPin, Phone, Share } from 'lucide-react-native';
import { PropsWithChildren, ReactElement, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Dimensions, NativeScrollEvent, NativeSyntheticEvent, Pressable, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import MapView, { Marker } from "react-native-maps";
import Animated, { FadeIn, interpolate, useAnimatedRef, useAnimatedStyle, useScrollOffset } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';
import { useFeedback } from '@/src/contexts/feedback-context';
import { useDialog } from '@/src/contexts/dialog-context';
import { shareRestaurante } from '@/src/helpers/utils/share';
import { useAuth } from '@/src/config/AuthContext';




const StyleAnimatedView = withUniwind(Animated.View);

type Props = PropsWithChildren<{
    headerImage: ReactElement;
    scrollEnabled?: boolean;
}>;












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





const StyledAnimatedView = withUniwind(Animated.View);
const StyledFeather = withUniwind(Feather);



export default function RestauranteDetalhes() {
    const { documentId } = useLocalSearchParams<{ documentId: string }>();
    const themeColorBackground = useThemeColor('background');
    const cores = useColors();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const scrollRef = useAnimatedRef<Animated.ScrollView>();
    const scrollOffset = useScrollOffset(scrollRef);
    const [scrollActivo, setScrollActivo] = useState(true);
    const { danger, success } = useFeedback();
    const { user } = useAuth();
    const dialog = useDialog();

    const [restaurante, setRestaurante] = useState<RestauranteProps | null>(null);
    const [cardapios, setCardapios] = useState<Cardapio[] | null>(null);
    const [isLikeLoading, setIsLikeLoading] = useState(false);


    const { height } = useWindowDimensions();
    const headerHeight = height * 0.4;
    const likesDoRestaurante = useMemo(
        () => restaurante?.user_likes ?? restaurante?.users_like ?? [],
        [restaurante?.user_likes, restaurante?.users_like]
    );
    const restauranteCurtido = useMemo(
        () => isLikedByUser(likesDoRestaurante, user),
        [likesDoRestaurante, user]
    );

    const carregarDados = async (options?: { silent?: boolean }) => {
        try {
            if (!options?.silent) {
                setLoading(true);
            }
            if (!documentId) {
                danger({
                    label: 'Erro',
                    description: 'ID do restaurante não fornecido',
                });
                router.back();
                return;
            }

            const dados = await buscarRestaurantePorId(documentId);

            if (dados) {
                setRestaurante(dados);
            } else if (!options?.silent) {
                dialog.danger({
                    title: 'Erro',
                    description: 'Restaurante não encontrado.',
                    actions: [{ label: 'OK', onPress: () => router.back() }],
                });
            }
        } catch (error) {
            console.error('Erro ao carregar dados:', error);
            if (!options?.silent) {
                dialog.danger({
                    title: 'Erro',
                    description: 'Não foi possível carregar os dados do restaurante. Tente novamente.',
                    actions: [{ label: 'OK', onPress: () => router.back() }],
                });
            }
        } finally {
            if (!options?.silent) {
                setLoading(false);
            }
        }
    };

    const carregarCardapios = async () => {
        try {
            if (!documentId) return;
            const dados = await buscarCardapiosPorRestauranteId(documentId)
            setCardapios(dados)
        } catch (error) {
            console.error('Erro ao carregar cardápios:', error);
        }
    }

    useEffect(() => {
        let isMounted = true;
        (async () => {
            if (!documentId) return;
            const cached = await getCachedRestaurante(documentId);
            if (cached && isMounted) {
                setRestaurante(cached);
                setLoading(false);
            }
            await carregarDados({ silent: !!cached });
            await carregarCardapios();
        })();
        return () => {
            isMounted = false;
        };
    }, [documentId]);

    const onRefresh = async () => {
        setRefreshing(true);
        await carregarDados();
        await carregarCardapios();
        setRefreshing(false);
    };

    const handleScroll = (
        event: NativeSyntheticEvent<NativeScrollEvent>
    ) => {
        const {
            layoutMeasurement,
            contentOffset,
            contentSize,
        } = event.nativeEvent;

        const isEndReached =
            layoutMeasurement.height + contentOffset.y >=
            contentSize.height - 20;

        if (isEndReached) {
            console.log("Chegou ao fim do scroll");
            setScrollActivo(false);
        }
        if (!isEndReached && !scrollActivo) {
            setScrollActivo(true);
        }
    };


    const handleScrollToTop = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const { contentOffset } = event.nativeEvent;

        if (contentOffset.y <= 0 && !scrollActivo) {
            console.log("Scroll de comidas chegou ao topo! Reativando scroll principal");
            setScrollActivo(true);
        }
    };

    const scrollToTop = () => {
        scrollRef.current?.scrollTo({
            y: 0,
            animated: true,
        });
        setScrollActivo(true);
    };

    const handleAlternarLike = async () => {
        if (!documentId || isLikeLoading) return;

        if (!user) {
            danger({
                label: 'Autenticacao necessaria',
                description: 'Inicie sessão para gerir favoritos.',
            });
            return;
        }

        const shouldLike = !restauranteCurtido;
        setIsLikeLoading(true);
        try {
            const result = await alternarLikeRestaurante(documentId, { shouldLike });
            setRestaurante((prev) => {
                if (!prev) return prev;
                return {
                    ...prev,
                    user_likes: result.likes,
                    users_like: result.likes,
                };
            });
            success({
                label: shouldLike
                    ? 'Restaurante adicionado aos favoritos'
                    : 'Restaurante removido dos favoritos',
                duration: 1800,
            });
        } catch (error: any) {
            console.error('Erro ao alternar like do restaurante:', error);
            danger({
                label: 'Erro ao atualizar favorito',
                description: 'Não foi possível atualizar o like do restaurante.',
            });
        } finally {
            setIsLikeLoading(false);
        }
    };

    const headerAnimatedStyle = useAnimatedStyle(() => {
        return {
            opacity: interpolate(
                scrollOffset.get(),
                [-headerHeight, 0, headerHeight / 2],
                [1, 1, 0]
            ),
            transform: [
                {
                    translateY: interpolate(
                        scrollOffset.get(),
                        [-headerHeight, 0, headerHeight],
                        [-headerHeight / 2, 0, headerHeight * 0.75]
                    ),
                },
                {
                    scale: interpolate(
                        scrollOffset.get(),
                        [-headerHeight, 0, headerHeight],
                        [2, 1, 1]
                    ),
                },
            ],
        };
    });

    if (loading && !restaurante) {
        return (
            <View className="flex-1 bg-background">
                <View style={{ height: headerHeight }}>
                    <Skeleton isLoading className="h-full w-full" variant="shimmer" />
                </View>
                <View className="p-4 -mt-[100px]">
                    <Skeleton isLoading className="w-24 h-24 rounded-full mb-4" variant="pulse" />
                    <Skeleton isLoading className="h-6 w-56 rounded-full mb-2" variant="pulse" />
                    <Skeleton isLoading className="h-4 w-40 rounded-full mb-4" variant="pulse" />
                    <Skeleton isLoading className="h-4 w-full rounded-full mb-2" variant="pulse" />
                    <Skeleton isLoading className="h-4 w-5/6 rounded-full mb-2" variant="pulse" />
                    <Skeleton isLoading className="h-4 w-2/3 rounded-full" variant="pulse" />
                </View>
            </View>
        );
    }

    // Se não encontrou o restaurante
    if (!restaurante) {
        return (
            <SafeAreaView className="flex-1 justify-center items-center bg-background">
                <AppText className="font-quicksand-bold text-lg text-center px-4">
                    Restaurante não encontrado
                </AppText>
                <Pressable
                    onPress={() => router.back()}
                    className="mt-4 bg-primaria p-3 rounded-lg"
                >
                    <AppText className="text-white font-quicksand-bold">Voltar</AppText>
                </Pressable>
            </SafeAreaView>
        );
    }

    return (
        <StyledAnimatedView
            entering={FadeIn.delay(300)}
            className="flex-1 bg-background"
        >
            {/* Top bar */}
            <View
                className="flex-row items-center justify-between absolute left-5 right-5 z-50"
                style={{ top: insets.top + 8 }}
            >

                <Pressable onPress={router.back}>
                    <StyledFeather
                        name="chevron-left"
                        size={26}
                        className="text-foreground"
                    />
                </Pressable>

                <View className="flex-row gap-2 items-center">
                    <Button
                        size='sm'
                        isIconOnly
                        className='rounded-md dark:bg-black/0'
                        variant='tertiary'
                        onPress={() => router.push('/(home)/(tabs)/explorar')}
                    >
                        <Home color={cores.foreground} size={24} />
                    </Button>
                    <Button
                        size='sm'
                        isIconOnly
                        className='rounded-md dark:bg-black/0'
                        variant='tertiary'
                        onPress={() => {
                            if (!documentId) return;
                            const imageUrl = typeof restaurante?.imagem === 'string'
                                ? restaurante.imagem
                                : restaurante?.imagem?.uri ?? null;
                            void shareRestaurante({
                                documentId,
                                nome: restaurante?.nome,
                                imagemUrl: imageUrl,
                            });
                        }}
                    >
                        <Share color={cores.foreground} size={24} />
                    </Button>
                    <Button
                        size='sm'
                        isIconOnly
                        className='rounded-md dark:bg-black/0'
                        variant='tertiary'
                        onPress={handleAlternarLike}
                        isDisabled={isLikeLoading}
                    >
                        {isLikeLoading ? (
                            <Spinner size='sm' />
                        ) : (
                            <Heart
                                color={restauranteCurtido ? cores.accent : cores.foreground}
                                fill={restauranteCurtido ? cores.accent : 'transparent'}
                                size={24}
                            />
                        )}
                    </Button>
                    {!scrollActivo &&
                        <Button size='sm' isIconOnly className='rounded-md' variant='primary' onPress={scrollToTop}>
                            <ChevronUp color={"white"} size={24} />
                        </Button>
                    }
                </View>
            </View>

            {/* Parallax scroll */}

            <Animated.ScrollView
                ref={scrollRef}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: insets.bottom + 12 }}
                onScroll={handleScroll}
                scrollEnabled={scrollActivo}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={cores.accent}
                        colors={[cores.accent]}
                        title="Atualizando restaurante..."
                        titleColor={cores.foreground}
                    />
                }

            >
                <StyleAnimatedView
                    className="overflow-hidden"
                    style={[{ height: headerHeight }, headerAnimatedStyle]}
                >
                    <Image
                        source={typeof restaurante?.imagem === 'string' ? { uri: restaurante.imagem } : restaurante?.imagem || require('@/assets/images/restaurante.png')}
                        style={styles.image}
                    />
                    <LinearGradient
                        colors={[
                            colorKit.setAlpha(themeColorBackground, 0).hex(),
                            themeColorBackground,
                        ]}
                        style={styles.gradient}
                    />
                </StyleAnimatedView>
                <View className="flex-1 p-0 overflow-hidden -mt-[100px] z-50">



                    <View className=''>
                        <View className='flex px-4'>
                            <View className='flex items-center'>
                                <Avatar alt="junior" size="lg" className="size-24 border-foreground/20">
                                    {restaurante?.logo && (
                                        <Avatar.Image
                                            source={typeof restaurante.logo === 'string' ? { uri: restaurante.logo } : restaurante.logo}
                                        />
                                    )}
                                    <Avatar.Fallback>
                                        <HandPlatter color={cores.accent} />
                                    </Avatar.Fallback>
                                </Avatar>
                            </View>

                            <View>
                                <AppText className="text-foreground text-3xl font-titulo mr-3 ">
                                    {restaurante?.nome}
                                </AppText>
                                <AppText className=" font-semibold dark:text-accent">
                                    {restaurante?.slogan}
                                </AppText>
                                <StarRating size={15} rating={restaurante?.rating || 0} color={cores.accent} />

                            </View>

                        </View>



                        <View
                            style={{
                                shadowColor: '#000',
                                shadowOffset: { width: 0, height: 2 },
                                shadowOpacity: 0.25,
                                elevation: 5,
                            }}
                            className="flex flex-row items-center justify-between mb-2"
                        >
                        </View>
                    </View>
                    <AppText className='my-5 px-4 text-foreground font-medium text-[15px]'>
                        {'Descrição do restaurante: Restaurante Sabor Caseiro oferece pratos deliciosos e caseiros que trazem o sabor da culinária tradicional. Venha experimentar nossas especialidades preparadas com ingredientes frescos e muito amor!'}
                    </AppText>



                    <View className="mt-5 px-4">

                        {restaurante?.latitude && restaurante?.longitude && (
                            <View className="h-48 rounded-3xl overflow-hidden" style={{
                                shadowColor: '#000',
                                shadowOffset: { width: 0, height: 2 },
                                shadowOpacity: 0.25,
                                shadowRadius: 3.84,
                                elevation: 5,
                            }}>
                                <MapView
                                    style={StyleSheet.absoluteFillObject}
                                    mapType="standard"
                                    initialRegion={{
                                        latitude: parseFloat(restaurante.latitude),
                                        longitude: parseFloat(restaurante.longitude),
                                        latitudeDelta: 0.01,
                                        longitudeDelta: 0.01,
                                    }}
                                    scrollEnabled={false}
                                    zoomEnabled={true}
                                    pitchEnabled={false}
                                    rotateEnabled={false}
                                >
                                    <Marker
                                        coordinate={{
                                            latitude: parseFloat(restaurante.latitude),
                                            longitude: parseFloat(restaurante.longitude),
                                        }}
                                        pinColor="#F24E04"
                                    />
                                </MapView>
                            </View>
                        )}
                        <View className='p-2 flex gap-3 my-4'>
                            <View className='flex justify-between flex-row '>
                                <View className='flex flex-row gap-2'>
                                    <MapPin color={cores.foreground} size={18} />
                                    <AppText className='text-foreground text-sm'>
                                        Localização
                                    </AppText>
                                </View>
                                <AppText className='text-foreground text-sm font-semibold'>
                                    {restaurante?.localizacao || 'Não informado'}
                                </AppText>
                            </View>
                            <View className='flex justify-between flex-row text-foreground'>
                                <View className='flex flex-row gap-2'>
                                    <AtSign color={cores.foreground} size={18} />
                                    <AppText className='text-foreground text-sm'>
                                        Email
                                    </AppText>
                                </View>
                                <AppText className='text-foreground text-sm font-semibold'>
                                    {restaurante?.email || 'Não informado'}
                                </AppText>
                            </View>
                            <View className='flex justify-between flex-row '>
                                <View className='flex flex-row gap-2'>
                                    <Phone color={cores.foreground} size={18} />
                                    <AppText className='text-foreground text-sm'>
                                        Telefone
                                    </AppText>
                                </View>

                                <AppText className='text-foreground text-sm font-semibold'>
                                    {restaurante?.telefone || 'Não informado'}
                                </AppText>
                            </View>
                        </View>


                    </View>
                    <View className='my-4 flex gap-3 bg-accent dark:bg-background pt-3 dark:pt-0'>
                        <AppText className='mx-2 font-grafite text-4xl text-white'>
                            Promoções
                        </AppText>
                        <BannerCarousel banners={banners} />

                    </View>
                    <View style={{
                        height: Dimensions.get('window').height - 50,
                        marginTop: 40,
                    }}>



                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            snapToAlignment="start"
                            decelerationRate="fast"
                            snapToInterval={Dimensions.get('window').width}
                            contentContainerStyle={{
                                paddingHorizontal: 14,
                                gap: 20
                            }}




                        >
                            {cardapios && cardapios.length > 0 ? (
                                cardapios.map((cardapio: Cardapio) => (
                                    <View
                                        key={cardapio.documentId}
                                        style={{
                                            width: Dimensions.get('window').width - 50,
                                        }}
                                    >
                                        <AppText className="cabecalho-grafite py-6">{cardapio.nome}</AppText>
                                        <ScrollShadow LinearGradientComponent={LinearGradient}>
                                            <ScrollView
                                                showsVerticalScrollIndicator={false}
                                                scrollEventThrottle={16}
                                                onScroll={handleScrollToTop}
                                            >
                                                <View className="flex flex-row flex-wrap justify-center gap-2">
                                                    {cardapio.pratos && cardapio.pratos.map((prato, index) => (
                                                        <CardComidas
                                                            key={prato.documentId}
                                                            documentId={prato.documentId}
                                                            nome={prato.nome}
                                                            preco={prato.preco}
                                                            rating={prato.rating}
                                                            imagem={prato.imagem}
                                                            restauranteId={documentId}
                                                            onPress={() => {
                                                                if (prato.documentId) {
                                                                    router.push(`/(home)/pratoDetalhes/${prato.documentId}`)
                                                                }
                                                            }}
                                                        />
                                                    ))}
                                                </View>
                                            </ScrollView>
                                        </ScrollShadow>
                                    </View>
                                ))
                            ) : (
                                <View style={{
                                    width: Dimensions.get('window').width - 50,
                                }}>
                                    <AppText className="text-center text-foreground py-10">
                                        Este restaurante não tem cardápios disponíveis
                                    </AppText>
                                </View>
                            )}




                        </ScrollView>
                    </View>






                </View>
            </Animated.ScrollView>

            {/* Gradiente no topo */}
            <LinearGradient
                colors={[
                    cores.background,
                    colorKit.setAlpha(themeColorBackground, 0).hex(),
                ]}
                style={styles.topGradient}
            />
        </StyledAnimatedView>
    );
}

const styles = StyleSheet.create({
    image: {
        flex: 1,
    },
    topGradient: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 130,
        pointerEvents: 'none',
    },
    gradient: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 150,
        pointerEvents: 'none',
    },
});
