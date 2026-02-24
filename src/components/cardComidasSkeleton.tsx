import { Button, Card, PressableFeedback, Skeleton, useThemeColor } from "heroui-native";
import { Image, View } from "react-native";
import { AppText } from "./app-text";
import { Plus } from "lucide-react-native";
import StarRating from "./starRating";
import { useAppTheme } from "../contexts/app-theme-context";
import { useState } from "react";
import { CardProdutoProps } from "./Props";

export default function CardComidasSkeleton() {
    const [isLoading, setIsLoading] = useState(true);

    return (
        <PressableFeedback className="rounded-3xl">
            <PressableFeedback.Ripple />
            <Card className="p-0 min-w-[150px] rounded-3xl min-h-[230px] flex">
                <Card.Body className="flex-1">
                    <Skeleton isLoading={isLoading} className="absolute w-full h-full">
                    </Skeleton>
                </Card.Body>

                <Card.Footer className="flex justify-center p-1">
                    <Skeleton isLoading={isLoading} className="h-5 mx-4 rounded" variant="pulse">
                    </Skeleton>
                    
                    <View className="flex flex-row justify-between px-2">
                        <Skeleton className="h-4 w-16 my-2 rounded" isLoading={isLoading} variant="pulse">
                        </Skeleton>
                        
                        <Skeleton className="h-4 w-12 my-2 rounded" isLoading={isLoading} variant="pulse">
                        </Skeleton>
                    </View>
                    
                    <Skeleton className="h-7 mx-5 rounded-full" isLoading={isLoading} variant="pulse">
                    </Skeleton>
                </Card.Footer>
            </Card>
        </PressableFeedback>
    );
}
