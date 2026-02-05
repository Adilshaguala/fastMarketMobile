import { Button, Popover, Select } from "heroui-native";
import { View } from "react-native";
import { AppText } from "../app-text";
import { Home } from "lucide-react-native";

export default function PopoverConfirmar() {
    return (
        <Popover>
            <Popover.Trigger asChild>
                <Button size="sm">
                    <Button.Label>Efectuar pagamento</Button.Label>
                </Button>
            </Popover.Trigger>

            <Popover.Portal>
                <Popover.Overlay />
                <Popover.Content >

                    <View className="gap-3 w-[250px]">
                        <AppText className="text-lg font-semibold text-foreground">
                            Confirmar Pagamento
                        </AppText>

                        <Popover.Description>
                        </Popover.Description>

                        <View>
                            <Select>
                                <AppText className="text-lg font-semibold text-foreground">
                                    Local de entrega
                                </AppText>
                                <Select.Trigger asChild>
                                    <Select.Value placeholder="selecione o local de entrega" />
                                </Select.Trigger>
                                <Select.Portal>
                                    <Select.Overlay />
                                    <Select.Content>
                                        <Select.Close />
                                        <Select.ListLabel>
                                            Os seus locais
                                        </Select.ListLabel>
                                        <Select.Item value="casa" label="casa">
                                            <Home />
                                            <Select.ItemLabel />
                                            <Select.ItemIndicator />
                                        </Select.Item>
                                    </Select.Content>
                                </Select.Portal>


                            </Select>




                        </View>

                        <View className="flex-row gap-2 mt-2">
                            <Button variant="secondary" className="flex-1">
                                <Button.Label>Cancelar</Button.Label>
                            </Button>
                            <Button className="flex-1">
                                <Button.Label>Confirmar</Button.Label>
                            </Button>
                        </View>
                    </View>
                </Popover.Content>
            </Popover.Portal>
        </Popover>
    )
}