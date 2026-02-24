import { AppText } from "@/src/components/app-text";
import PopoverEditarPerfil from "@/src/components/perfil/PopoverEditarPerfil";
import { useAuth } from "@/src/config/AuthContext";
import { useSettings } from "@/src/contexts/app-settings-context";
import { useAppTheme, type ThemeName } from "@/src/contexts/app-theme-context";
import { useFeedback } from "@/src/contexts/feedback-context";
import { useDialog } from "@/src/contexts/dialog-context";
import { apagarHistoricoPedidos } from "@/src/config/confStrapi";
import { useColors } from "@/src/func/cores";
import { useProfileAnimation } from "@/src/helpers/hooks/useProfileAnimation.ts";
import IPInput, { IPInputRef } from "@/src/components/inPutIP";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import {
    Accordion,
    Avatar,
    Button,
    FormField,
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
    Server,
    Store,
    Trash
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Animated, View } from "react-native";

export default function Perfil() {
    const colorForeground = useThemeColor("foreground");
    const colorAccent = useThemeColor("accent");
    const cores = useColors();
    const router = useRouter();
    const { logout, user, loading } = useAuth();
    const { settings, updateSetting } = useSettings();
    const { isDark, setTheme } = useAppTheme();
    const { success, warning, danger } = useFeedback();
    const dialog = useDialog();
    const [servidorOnline, setServidorOnline] = useState(
        settings.serverMode === 'online'
    );
    const [ip, setIp] = useState(settings.serverLocalIp);
    const [ipValido, setIpValido] = useState(true);
    const [limpandoHistorico, setLimpandoHistorico] = useState(false);
    const ipInputRef = useRef<IPInputRef>(null);

    useEffect(() => {
        setServidorOnline(settings.serverMode === 'online');
        setIp(settings.serverLocalIp);
        ipInputRef.current?.setValue(settings.serverLocalIp);
    }, [settings.serverMode, settings.serverLocalIp]);

    const handleIPChange = (newIP: string, valid: boolean) => {
        setIp(newIP);
        setIpValido(valid);
    };

    const handleServerModeChange = (isOnline: boolean) => {
        setServidorOnline(isOnline);
    };

    const handleSaveServerSettings = async () => {
        if (!servidorOnline && !ipValido) {
            warning({
                label: 'IP inválido',
                description: 'Informe um IP válido antes de guardar.',
            });
            return;
        }
        await updateSetting('serverMode', servidorOnline ? 'online' : 'local');
        if (!servidorOnline) {
            await updateSetting('serverLocalIp', ip);
        }
        success({
            label: 'Servidor atualizado',
            description: 'As configurações foram guardadas.',
        });
    };

    const handleDesabilitarHistorico = async (desabilitar: boolean) => {
        try {
            await updateSetting('saveOrderHistory', !desabilitar);

            if (desabilitar) {
                warning({
                    label: 'Histórico desabilitado',
                    description: 'Os pedidos finalizados não serão exibidos no histórico.',
                });
                return;
            }

            success({
                label: 'Histórico habilitado',
                description: 'Os pedidos voltarão a ser exibidos no histórico.',
            });
        } catch (error) {
            console.error('Erro ao atualizar preferência de histórico:', error);
            danger({
                label: 'Erro',
                description: 'Não foi possível atualizar a configuração do histórico.',
            });
        }
    };

    const handleLimparHistorico = () => {
        if (!user?.id) {
            warning({
                label: 'Utilizador inválido',
                description: 'Não foi possível identificar o utilizador.',
            });
            return;
        }

        dialog.show({
            title: 'Limpar histórico',
            description: 'Deseja apagar todos os pedidos do histórico?',
            variant: 'warning',
            actions: [
                { label: 'Cancelar', variant: 'tertiary' },
                {
                    label: 'Apagar tudo',
                    variant: 'danger',
                    onPress: async () => {
                        try {
                            setLimpandoHistorico(true);
                            const resultado = await apagarHistoricoPedidos(String(user.id));

                            if (resultado.total === 0) {
                                warning({
                                    label: 'Sem pedidos',
                                    description: 'Não há pedidos no histórico para apagar.',
                                });
                                return;
                            }

                            if (resultado.falhas === 0) {
                                success({
                                    label: 'Histórico limpo',
                                    description: `${resultado.removidos} ${resultado.removidos === 1 ? 'pedido removido' : 'pedidos removidos'} do histórico.`,
                                });
                                return;
                            }

                            warning({
                                label: 'Limpeza parcial',
                                description: `${resultado.removidos} removidos e ${resultado.falhas} com falha.`,
                            });
                        } catch (error) {
                            console.error('Erro ao limpar histórico:', error);
                            danger({
                                label: 'Erro',
                                description: 'Não foi possível limpar o histórico.',
                            });
                        } finally {
                            setLimpandoHistorico(false);
                        }
                    },
                },
            ],
        });
    };

    const {
        headerHeight,
        avatarSize,
        titleFontSize,
        subtitleOpacity,
        onScroll,
    } = useProfileAnimation();

    const handleLogout = async () => {
        await logout();
        router.replace('/(auth)/auth');
    };

    return (
        <View className="pt-10 flex-1 bg-background">
            {/* Header Animado */}
            <Animated.View
                style={{
                    height: headerHeight,
                    paddingHorizontal: 16,
                    justifyContent: 'center',
                }}
            >
                <Animated.View
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                    }}
                >
                    <Skeleton isLoading={loading} className="rounded-full" variant="pulse">
                        <Animated.View
                            style={{
                                width: avatarSize,
                                height: avatarSize,
                                borderRadius: 999,
                                overflow: 'hidden',
                            }}
                        >
                            <Avatar alt="avatar do usuário" size="lg" className="w-full h-full">
                                <Avatar.Image />
                                <Avatar.Fallback>
                                    {user?.username?.charAt(0)?.toUpperCase() || 'U'}
                                </Avatar.Fallback>
                            </Avatar>
                        </Animated.View>
                    </Skeleton>

                    <View className="flex-1 flex-row items-center justify-between">
                        <View className="flex-1">
                            <Animated.Text
                                style={{
                                    fontSize: titleFontSize,
                                    fontWeight: 'bold',
                                    color: colorForeground,
                                }}
                                numberOfLines={1}
                            >
                                {user?.username || 'Usuário'}
                            </Animated.Text>
                            <Animated.Text
                                style={{
                                    opacity: subtitleOpacity,
                                    color: colorForeground,
                                    fontSize: 14,
                                }}
                                numberOfLines={1}
                            >
                                {user?.email}
                            </Animated.Text>
                        </View>

                        <Animated.View
                            style={{
                                opacity: subtitleOpacity,
                            }}
                        >
                            <Button
                                size="sm"
                                variant="danger-soft"
                                className="bg-danger/10"
                                onPress={handleLogout}
                            >
                                <LogOut color={"red"} size={18} />
                                <Button.Label>Sair</Button.Label>
                            </Button>
                        </Animated.View>
                    </View>
                </Animated.View>
            </Animated.View>

            {/* Conteúdo com Scroll */}
            <ScrollShadow LinearGradientComponent={LinearGradient} className="flex-1">
                <Animated.ScrollView
                    className="flex-1"
                    onScroll={onScroll}
                    scrollEventThrottle={16}
                    contentContainerStyle={{ paddingBottom: 100 }}
                >
                    <View className="flex gap-3 p-3">
                        {/* Seção de Conta */}
                        <Accordion variant="surface">
                            {/* Suas Informações - abre popover */}
                            <PopoverEditarPerfil />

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
                                            Métodos de pagamento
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
                                    <FormField
                                        isSelected={isDark}
                                        onSelectedChange={(selected) => {
                                            // Sincroniza UI + settings persistidos.
                                            const nextTheme: ThemeName = selected ? 'dark' : 'light';
                                            setTheme(nextTheme);
                                            void updateSetting('theme', nextTheme);
                                        }}
                                    >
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
                                    <FormField
                                        isSelected={settings.notifications}
                                        onSelectedChange={(selected) => {
                                            // Salva preferência de notificações no settings.
                                            void updateSetting('notifications', selected);
                                        }}
                                    >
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

                            {/* Servidor (online/local + IP local) */}
                            <Accordion.Item value="servidor">
                                <Accordion.Trigger>
                                    <View className="flex flex-row gap-2 items-center">
                                        <Server color={colorAccent} />
                                        <AppText className="text-foreground font-semibold">
                                            Servidor
                                        </AppText>
                                    </View>
                                    <Accordion.Indicator />
                                </Accordion.Trigger>
                                <Accordion.Content>
                                    <View className="gap-3">
                                        <FormField
                                            isSelected={servidorOnline}
                                            onSelectedChange={handleServerModeChange}
                                        >
                                            <View className="flex-1">
                                                <FormField.Label>Servidor online</FormField.Label>
                                                <FormField.Description>
                                                    Se desativado, usa o servidor local com IP.
                                                </FormField.Description>
                                            </View>
                                            <FormField.Indicator />
                                        </FormField>

                                        {!servidorOnline && (
                                            <IPInput
                                                ref={ipInputRef}
                                                defaultValue={ip}
                                                label="Endereço IP do Servidor"
                                                description="Configure o IP do servidor local"
                                                onIPChange={handleIPChange}
                                                isRequired
                                            />
                                        )}

                                        <Button
                                            size="sm"
                                            className="self-start px-4"
                                            isDisabled={!servidorOnline && !ipValido}
                                            onPress={handleSaveServerSettings}
                                        >
                                            <Button.Label>Guardar</Button.Label>
                                        </Button>
                                    </View>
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
                                        <FormField
                                            isSelected={!settings.saveOrderHistory}
                                            onSelectedChange={(selected) => {
                                                void handleDesabilitarHistorico(selected);
                                            }}
                                        >
                                            <View className="flex-1">
                                                <FormField.Label>Desabilitar histórico</FormField.Label>
                                                <FormField.Description>
                                                    Desabilita o histórico de pedidos feitos
                                                </FormField.Description>
                                            </View>
                                            <FormField.Indicator />
                                        </FormField>
                                        <Button
                                            size="sm"
                                            variant="danger-soft"
                                            className="bg-danger/10"
                                            isDisabled={limpandoHistorico || !user?.id}
                                            onPress={handleLimparHistorico}
                                        >
                                            <Trash size={18} color={cores.danger} />
                                            <Button.Label>
                                                {limpandoHistorico ? 'Limpando...' : 'Limpar Histórico'}
                                            </Button.Label>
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
                                            Produzido pela FastMarket LLC em 2025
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
                </Animated.ScrollView>
            </ScrollShadow>

        </View>
    );
}


