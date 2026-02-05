import { AppText } from "@/src/components/app-text";
import PopoverEditarPerfil from "@/src/components/perfil/PopoverEditarPerfil";
import { useAuth } from "@/src/config/AuthContext";
import { useColors } from "@/src/func/cores";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Link } from "expo-router";
import {
    Accordion,
    Avatar,
    Button,
    FormField,
    PressableFeedback,
    ScrollShadow,
    Skeleton,
    useThemeColor
} from "heroui-native";
import {
    BellRing,
    Brush,
    Clock,
    HandCoins,
    LogOut,
    MapPin,
    MessageCircleQuestionMark,
    Store,
    Trash,
    UserPen
} from "lucide-react-native";
import { useState } from "react";
import { ScrollView, View } from "react-native";

export default function Perfil() {
    const colorForeground = useThemeColor("foreground");
    const colorAccent = useThemeColor("accent");
    const cores = useColors();
    const router = useRouter();
    const { logout, user, loading } = useAuth();

    const [isEditPopoverOpen, setIsEditPopoverOpen] = useState(false);

    const handleLogout = async () => {
        await logout();
        router.replace('/(auth)/auth');
    };

    return (
        <View className="pt-10 flex-1 bg-background">
            {/* Header */}
            <View
                style={{
                    height: 120,
                    paddingHorizontal: 16,
                    justifyContent: 'center',
                }}
            >
                <View
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                    }}
                >
                    <Skeleton isLoading={loading} className="rounded-full" variant="pulse">
                        <View
                            style={{
                                width: 64,
                                height: 64,
                                borderRadius: 999,
                                overflow: 'hidden',
                            }}
                        >
                            <Avatar alt="avatar do usuario" size="lg" className="w-full h-full">
                                <Avatar.Image />
                                <Avatar.Fallback>
                                    {user?.username?.charAt(0)?.toUpperCase() || 'U'}
                                </Avatar.Fallback>
                            </Avatar>
                        </View>
                    </Skeleton>

                    <View className="flex-1 flex-row items-center justify-between">
                        <View className="flex-1">
                            <AppText
                                style={{
                                    fontSize: 18,
                                    fontWeight: 'bold',
                                    color: colorForeground,
                                }}
                                numberOfLines={1}
                            >
                                {user?.username || 'Usuário'}
                            </AppText>
                            <AppText
                                style={{
                                    color: colorForeground,
                                    fontSize: 14,
                                }}
                                numberOfLines={1}
                            >
                                {user?.email}
                            </AppText>
                        </View>

                        <Button
                            size="sm"
                            variant="danger-soft"
                            className="bg-danger/10"
                            onPress={handleLogout}
                        >
                            <LogOut color={"red"} size={18} />
                            <Button.Label>Log Out</Button.Label>
                        </Button>
                    </View>
                </View>
            </View>

            {/* Conteúdo com Scroll */}
            <ScrollShadow LinearGradientComponent={LinearGradient} className="flex-1">
                <ScrollView
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 100 }}
                >
                    <View className="flex gap-3 p-3">
                        {/* Seção de Conta */}
                        <Accordion variant="surface">
                            {/* Suas Informações */}
                            <PressableFeedback
                                className="rounded-3xl"
                                onPress={() => setIsEditPopoverOpen(true)}
                            >
                                <PressableFeedback.Ripple />
                                <View className="rounded-3xl p-5 flex flex-row items-center gap-2">
                                    <UserPen color={colorAccent} />
                                    <AppText className="text-foreground font-semibold flex-1">
                                        Suas informações
                                    </AppText>
                                    <AppText className="text-muted-foreground text-sm">
                                        Editar
                                    </AppText>
                                </View>
                            </PressableFeedback>

                            {/* Locais de Entrega */}
                            <Accordion.Item value="locais">
                                <Accordion.Trigger>
                                    <View className="flex flex-row gap-2 items-center">
                                        <MapPin color={colorAccent} />
                                        <AppText className="text-foreground font-semibold">
                                            Locais de entrega
                                        </AppText>
                                    </View>
                                    <Accordion.Indicator />
                                </Accordion.Trigger>
                                <Accordion.Content>
                                    <View className="py-2">
                                        <AppText className="text-muted-foreground">
                                            Nenhum local de entrega adicionado
                                        </AppText>
                                        <Button variant="secondary" size="sm" className="mt-2">
                                            <Button.Label>Adicionar local</Button.Label>
                                        </Button>
                                    </View>
                                </Accordion.Content>
                            </Accordion.Item>

                            {/* Métodos de Pagamento */}
                            <Accordion.Item value="pagamentos">
                                <Accordion.Trigger>
                                    <View className="flex flex-row gap-2 items-center">
                                        <HandCoins color={colorAccent} />
                                        <AppText className="text-foreground font-semibold">
                                            Métodos de pagamentos
                                        </AppText>
                                    </View>
                                    <Accordion.Indicator />
                                </Accordion.Trigger>
                                <Accordion.Content>
                                    <View className="py-2">
                                        <AppText className="text-muted-foreground">
                                            Nenhum método de pagamento adicionado
                                        </AppText>
                                        <Button variant="secondary" size="sm" className="mt-2">
                                            <Button.Label>Adicionar método</Button.Label>
                                        </Button>
                                    </View>
                                </Accordion.Content>
                            </Accordion.Item>
                        </Accordion>

                        {/* Seção de Configurações */}
                        <Accordion variant="surface">
                            {/* Aparência */}
                            <Accordion.Item value="aparencia">
                                <Accordion.Trigger>
                                    <View className="flex flex-row gap-2 items-center">
                                        <Brush color={colorAccent} />
                                        <AppText className="text-foreground font-semibold">
                                            Aparência
                                        </AppText>
                                    </View>
                                    <Accordion.Indicator />
                                </Accordion.Trigger>
                                <Accordion.Content>
                                    <FormField>
                                        <View className="flex-1">
                                            <FormField.Label>Tema escuro</FormField.Label>
                                            <FormField.Description>
                                                Deixa a aparência com tons escuros
                                            </FormField.Description>
                                        </View>
                                        <FormField.Indicator />
                                    </FormField>
                                </Accordion.Content>
                            </Accordion.Item>

                            {/* Notificações */}
                            <Accordion.Item value="notificacoes">
                                <Accordion.Trigger>
                                    <View className="flex flex-row gap-2 items-center">
                                        <BellRing color={colorAccent} />
                                        <AppText className="text-foreground font-semibold">
                                            Notificações
                                        </AppText>
                                    </View>
                                    <Accordion.Indicator />
                                </Accordion.Trigger>
                                <Accordion.Content>
                                    <FormField>
                                        <View className="flex-1">
                                            <FormField.Label>Permitir Notificações</FormField.Label>
                                            <FormField.Description>
                                                Permite que a aplicação envie notificações mesmo em segundo plano
                                            </FormField.Description>
                                        </View>
                                        <FormField.Indicator />
                                    </FormField>
                                </Accordion.Content>
                            </Accordion.Item>

                            {/* Histórico */}
                            <Accordion.Item value="historico">
                                <Accordion.Trigger>
                                    <View className="flex flex-row gap-2 items-center">
                                        <Clock color={colorAccent} />
                                        <AppText className="text-foreground font-semibold">
                                            Histórico
                                        </AppText>
                                    </View>
                                    <Accordion.Indicator />
                                </Accordion.Trigger>
                                <Accordion.Content>
                                    <View className="gap-2">
                                        <FormField>
                                            <View className="flex-1">
                                                <FormField.Label>Desabilitar histórico</FormField.Label>
                                                <FormField.Description>
                                                    Desabilita o histórico de pedidos feitos
                                                </FormField.Description>
                                            </View>
                                            <FormField.Indicator />
                                        </FormField>
                                        <Button size="sm" variant="danger-soft" className="bg-danger/10">
                                            <Trash size={18} color={cores.danger} />
                                            <Button.Label>Limpar Histórico</Button.Label>
                                        </Button>
                                    </View>
                                </Accordion.Content>
                            </Accordion.Item>

                            {/* Sobre */}
                            <Accordion.Item value="sobre">
                                <Accordion.Trigger>
                                    <View className="flex flex-row gap-2 items-center">
                                        <Store color={colorAccent} />
                                        <AppText className="text-foreground font-semibold">
                                            Sobre nós
                                        </AppText>
                                    </View>
                                    <Accordion.Indicator />
                                </Accordion.Trigger>
                                <Accordion.Content>
                                    <View className="gap-1">
                                        <AppText className="text-foreground">
                                            Produzido por FastMarket LCC 2025
                                        </AppText>
                                        <AppText className="text-foreground">Versão 2.0.0</AppText>
                                        <Link
                                            href="https://termosecondicoes.com"
                                            className="text-sky-600 underline mt-1"
                                        >
                                            Termos e condições
                                        </Link>
                                    </View>
                                </Accordion.Content>
                            </Accordion.Item>

                            {/* Suporte */}
                            <Accordion.Item value="suporte">
                                <Accordion.Trigger>
                                    <View className="flex flex-row gap-2 items-center">
                                        <MessageCircleQuestionMark color={colorAccent} />
                                        <AppText className="text-foreground font-semibold">
                                            Suporte
                                        </AppText>
                                    </View>
                                    <Accordion.Indicator />
                                </Accordion.Trigger>
                                <Accordion.Content>
                                    <View className="gap-1">
                                        <AppText className="text-foreground">
                                            Email: suporte@fastmarket.com
                                        </AppText>
                                        <AppText className="text-foreground">
                                            Telefone: +258 84 123 4567
                                        </AppText>
                                        <Link
                                            href="https://suporte.fastmarket.com"
                                            className="text-sky-600 underline mt-1"
                                        >
                                            Central de ajuda
                                        </Link>
                                    </View>
                                </Accordion.Content>
                            </Accordion.Item>
                        </Accordion>
                    </View>
                </ScrollView>
            </ScrollShadow>

            {/* Popover de Edição */}
            <PopoverEditarPerfil
                isOpen={isEditPopoverOpen}
                onClose={() => setIsEditPopoverOpen(false)}
            />
        </View>
    );
}