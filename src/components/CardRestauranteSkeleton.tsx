import { Card, PressableFeedback, Skeleton, useThemeColor } from "heroui-native";
import { Image, View } from "react-native";
import { AppText } from "./app-text";
import { MapPin, Play } from "lucide-react-native";
import StarRating from "./starRating";
import { useAppTheme } from "../contexts/app-theme-context";
import { use, useState } from "react";

export default function CardRestauranteSkeleton() {
    const { currentTheme, setTheme, isLight } = useAppTheme();
    const accentColor = useThemeColor('accent');
    const [isLoading, setIsLoading] = useState(true);

    return (
        <PressableFeedback className="rounded-3xl">
            <PressableFeedback.Ripple />
            <Card className="min-w-[310px] p-2 flex flex-row  gap-2">
                <Card.Body className="justify-center items-center">
                    <Skeleton isLoading={true} variant="pulse" className="w-20 h-20 rounded-3xl">
                    </Skeleton>
                </Card.Body>
                <Card.Footer className="flex-1 flex flex-row">
                    <View className="flex-1 flex ">
                        <Skeleton variant='pulse' isLoading={true} className="w-14 h-5 my-2 rounded">
                        </Skeleton>
                        <Skeleton variant='pulse' isLoading={true} className=" h-3.5 rounded">
                        </Skeleton>
                        <Skeleton variant='pulse' isLoading={true} className=" w-20 h-3.5 my-1 rounded">
                        </Skeleton>
                        <Skeleton isLoading={true} variant="pulse" className=" w-28 h-4 rounded">
                        </Skeleton>

                    </View>

                </Card.Footer>
            </Card>
        </PressableFeedback>

    )
}
