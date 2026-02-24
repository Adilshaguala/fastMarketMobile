// components/StarRating.tsx
import { AppText } from "./app-text";
import { View } from "react-native";
import { Star } from "lucide-react-native"; // ← Mudança aqui

interface StarRatingProps {
  rating: number;
  maxStars?: number;
  size?: number;
  color?: string;
  showRating?: boolean;
}

export default function StarRating({ 
  rating, 
  maxStars = 5,
  size = 16, 
  color = "orange",
  showRating = true 
}: StarRatingProps) {
  const stars = [];
  
  for (let i = 1; i <= maxStars; i++) {
    if (i <= Math.floor(rating)) {
      // Estrela cheia
      stars.push(
        <Star
          key={i}
          size={size}
          fill={color}
          color={color}
        />
      );
    } else if (i === Math.ceil(rating) && rating % 1 !== 0) {
      // Estrela parcial (meia estrela)
      const percentage = (rating % 1) * 100;
      stars.push(
        <View key={i} style={{ position: 'relative' }}>
          <Star size={size} color="#D1D5DB" fill="#D1D5DB" />
          <View 
            style={{ 
              position: 'absolute',
              top: 0,
              left: 0,
              overflow: 'hidden',
              width: `${percentage}%` 
            }}
          >
            <Star size={size} fill={color} color={color} />
          </View>
        </View>
      );
    } else {
      // Estrela vazia
      stars.push(
        <Star
          key={i}
          size={size}
          color="#D1D5DB"
          fill="#D1D5DB"
        />
      );
    }
  }
  
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {stars}
      {showRating && (
        <AppText className="ml-1  font-titulo text-foreground">
          {rating.toFixed(1)}
        </AppText>
      )}
    </View>
  );
}
