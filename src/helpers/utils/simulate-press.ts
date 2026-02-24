import * as Haptics from 'expo-haptics';
import { showGlobalFeedback } from '@/src/contexts/feedback-context';

export const simulatePress = () => {
  if (__DEV__) {
    showGlobalFeedback({
      variant: 'info',
      label: 'Pressed',
      withHaptics: false,
    });
  }

  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};
