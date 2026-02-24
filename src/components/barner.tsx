// components/BannerCarousel.tsx
import { View, Pressable, Dimensions, ScrollView, NativeScrollEvent, NativeSyntheticEvent, ImageBackground } from "react-native";
import { useState, useRef, useEffect } from "react";
import { ChevronRight } from "lucide-react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { BannerCarouselProps } from "./Props";

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BANNER_WIDTH = SCREEN_WIDTH - 48;
const BANNER_SPACING = 16;



export default function BannerCarousel({ 
  banners, 
  autoPlay = true,
  autoPlayInterval = 3000,
  onScroll,
  onRestaurantePress
}: BannerCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  // Auto-play
  useEffect(() => {
    if (!autoPlay || banners.length <= 1) return;

    const interval = setInterval(() => {
      const nextIndex = (activeIndex + 1) % banners.length;
      const scrollPosition = nextIndex * (BANNER_WIDTH + BANNER_SPACING) + BANNER_SPACING;
      scrollViewRef.current?.scrollTo({
        x: scrollPosition,
        animated: true,
      });
      setActiveIndex(nextIndex);
    }, autoPlayInterval);

    return () => clearInterval(interval);
  }, [activeIndex, autoPlay, autoPlayInterval, banners.length]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round((scrollPosition - BANNER_SPACING) / (BANNER_WIDTH + BANNER_SPACING));
    setActiveIndex(Math.max(0, Math.min(index, banners.length - 1)));
    
    // Chama o onScroll externo se fornecido
    if (onScroll) {
      onScroll(event);
    }
  };

  const handleRestaurantePress = (restauranteId: string) => {
    if (onRestaurantePress) {
      onRestaurantePress(restauranteId);
    }
  };

  return (
    <View className="mb-4">
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled={false}
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        decelerationRate="fast"
        snapToInterval={BANNER_WIDTH + BANNER_SPACING}
        snapToAlignment="start"
        contentInset={{ left: BANNER_SPACING, right: BANNER_SPACING }}
        contentContainerStyle={{ paddingHorizontal: BANNER_SPACING, gap: BANNER_SPACING }}
      >
        {banners.map((banner) => (
          <View
            key={banner.documentId}
            className="rounded-3xl overflow-hidden"
            style={{
              width: BANNER_WIDTH,
              height: 180,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 4.65,
              elevation: 8,
            }}
          >
            <ImageBackground
              source={banner.imagem}
              className="flex-1 w-full justify-end"
              resizeMode="cover"
            >
              {/* Gradiente escuro no fundo para melhor visibilidade */}
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.6)']}
                className="absolute bottom-0 left-0 right-0 h-24"
              />

              {/* Botão do Patrocinador */}
              {banner.restauranteId && banner.restauranteLogo && (
                <Pressable
                  onPress={() => handleRestaurantePress(banner.restauranteId!)}
                  className="absolute bottom-4 right-4 bg-white rounded-full flex-row items-center px-3 py-2"
                  style={{
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.25,
                    shadowRadius: 3.84,
                    elevation: 5,
                  }}
                >
                  <View className="w-8 h-8 rounded-full overflow-hidden mr-1 bg-white">
                    <ImageBackground
                      source={banner.restauranteLogo}
                      className="w-full h-full"
                      resizeMode="cover"
                    />
                  </View>
                  <ChevronRight size={20} color="#F24E04" />
                </Pressable>
              )}
            </ImageBackground>
          </View>
        ))}
      </ScrollView>

      {/* Indicadores de paginação */}
      <View className="flex-row justify-center items-center mt-3 gap-2">
        {banners.map((banner, index) => (
          <View
            key={banner.documentId}
            className={`h-2 rounded-full transition-all ${
              index === activeIndex
                ? 'w-8 bg-white'
                : 'w-2 bg-gray-300'
            }`}
          />
        ))}
      </View>
    </View>
  );
}
