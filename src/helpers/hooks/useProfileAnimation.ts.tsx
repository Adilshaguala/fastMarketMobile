import {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';

const HEADER_MAX_HEIGHT = 120;
const HEADER_MIN_HEIGHT = 60;
const HEADER_SCROLL_DISTANCE = HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT;

export function useProfileAnimation() {
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const headerStyle = useAnimatedStyle(() => ({
    height: interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE],
      [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
      Extrapolate.CLAMP
    ),
    paddingHorizontal: 16,
    justifyContent: 'center' as const,
  }));

  const avatarStyle = useAnimatedStyle(() => ({
    width: interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE],
      [64, 40],
      Extrapolate.CLAMP
    ),
    height: interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE],
      [64, 40],
      Extrapolate.CLAMP
    ),
    borderRadius: 999,
    overflow: 'hidden' as const,
  }));

  const titleStyle = useAnimatedStyle(() => ({
    fontSize: interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE],
      [18, 14],
      Extrapolate.CLAMP
    ),
    fontWeight: 'bold' as const,
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE / 2],
      [1, 0],
      Extrapolate.CLAMP
    ),
    fontSize: 14,
  }));

  const logoutButtonStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE / 2],
      [1, 0],
      Extrapolate.CLAMP
    ),
  }));

  return {
    scrollHandler,
    headerStyle,
    avatarStyle,
    titleStyle,
    subtitleStyle,
    logoutButtonStyle,
    HEADER_SCROLL_DISTANCE,
  };
}