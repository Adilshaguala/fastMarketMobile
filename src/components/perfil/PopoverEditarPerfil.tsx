import { AppText } from "@/src/components/app-text";
import { useAuth } from "@/src/config/AuthContext";
import { atualizarPerfil } from "@/src/config/confStrapi";
import { useColors } from "@/src/func/cores";
import { getErrorMessage, isEmpty, isValidEmail } from "@/src/func/utilitarios";
import { LinearGradient } from "expo-linear-gradient";
import { Button, Popover, PressableFeedback, ScrollShadow, Spinner, TextField, useThemeColor } from "heroui-native";
import { AtSign, Phone, User, UserPen, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, ScrollView, View } from "react-native";
import { useFeedback } from "@/src/contexts/feedback-context";

interface PopoverEditarPerfilProps {
    onSuccess?: () => void;
}

export default function PopoverEditarPerfil({ onSuccess }: PopoverEditarPerfilProps) {
    const cores = useColors();
    const colorAccent = useThemeColor("accent");
    const { user, refreshUser } = useAuth();
    const { success, danger } = useFeedback();

    const [isOpen, setIsOpen] = useState(false);

    const [username, setUsername] = useState(user?.username || '');
    const [email, setEmail] = useState(user?.email || '');
    const [telefone, setTelefone] = useState(user?.telefone || '');
    const [endereco, setEndereco] = useState(user?.endereco || '');

    const [usernameError, setUsernameError] = useState('');
    const [emailError, setEmailError] = useState('');

    const [usernameInvalid, setUsernameInvalid] = useState(false);
    const [emailInvalid, setEmailInvalid] = useState(false);

    const [usernameTouched, setUsernameTouched] = useState(false);
    const [emailTouched, setEmailTouched] = useState(false);

    const [isLoading, setIsLoading] = useState(false);

    // Atualiza os campos quando o user mudar
    useEffect(() => {
        if (user) {
            setUsername(user.username || '');
            setEmail(user.email || '');
            setTelefone(user.telefone || '');
            setEndereco(user.endereco || '');
        }
    }, [user]);

    const validateUsername = (): boolean => {
        if (isEmpty(username)) {
            setUsernameError('O nome é obrigatório');
            return true;
        } else if (username.length < 2) {
            setUsernameError('Nome muito curto');
            return true;
        }
        setUsernameError('');
        return false;
    };

    const validateEmail = (): boolean => {
        if (isEmpty(email)) {
            setEmailError('O email é obrigatório');
            return true;
        } else if (!isValidEmail(email)) {
            setEmailError('Email inválido');
            return true;
        }
        setEmailError('');
        return false;
    };

    const showSuccessToast = () => {
        success({
            label: 'Perfil atualizado',
            description: 'Os seus dados foram atualizados com sucesso',
        });
    };

    const showErrorToast = (description: string) => {
        danger({
            label: 'Erro ao atualizar',
            description,
        });
    };

    const handleAtualizar = async () => {
        const usernameIsInvalid = validateUsername();
        const emailIsInvalid = validateEmail();

        if (usernameIsInvalid || emailIsInvalid) {
            return;
        }

        setIsLoading(true);
        try {
            await atualizarPerfil(user.id, {
                username,
                email,
                telefone,
                endereco,
            });

            // Atualiza os dados do usuário no contexto
            if (refreshUser) {
                await refreshUser();
            }

            showSuccessToast();
            onSuccess?.();
            handleClose();
        } catch (error) {
            showErrorToast(getErrorMessage(error));
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        // Reset aos valores originais
        setUsername(user?.username || '');
        setEmail(user?.email || '');
        setTelefone(user?.telefone || '');
        setEndereco(user?.endereco || '');
        setUsernameTouched(false);
        setEmailTouched(false);
        setIsOpen(false);
    };

    useEffect(() => {
        if (usernameTouched) {
            setUsernameInvalid(validateUsername());
        }
    }, [username, usernameTouched]);

    useEffect(() => {
        if (emailTouched) {
            setEmailInvalid(validateEmail());
        }
    }, [email, emailTouched]);

    const handleOpenChange = (open: boolean) => {
        if (!open) {
            handleClose();
            return;
        }
        setIsOpen(true);
    };

    return (
        <Popover isOpen={isOpen} onOpenChange={handleOpenChange}>
            <Popover.Trigger asChild>
                <PressableFeedback className="rounded-3xl">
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
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Overlay className="bg-background/35" />
                <Popover.Content className="w-[90%] max-h-[80%] p-0">
                <KeyboardAvoidingView behavior="padding" className="flex-1">
                    {/* Header */}
                    <View className="flex flex-row justify-between items-center p-4 border-b border-surface">
                        <AppText className="text-foreground font-bold text-lg">
                            Editar Perfil
                        </AppText>
                        <Button
                            isIconOnly
                            variant="ghost"
                            size="sm"
                            onPress={handleClose}
                        >
                            <X color={cores.foreground} size={20} />
                        </Button>
                    </View>

                    {/* Form */}
                    <ScrollShadow LinearGradientComponent={LinearGradient} className="flex-1">
                        <ScrollView className="p-4" showsVerticalScrollIndicator={false}>
                            <View className="flex gap-4">
                                {/* Nome de usuário */}
                                <TextField
                                    isRequired
                                    isInvalid={usernameInvalid && usernameTouched}
                                >
                                    <TextField.Label>Nome de usuário</TextField.Label>
                                    <View className="w-full flex-row items-center">
                                        <User
                                            size={22}
                                            color={cores.foreground}
                                            style={{ position: "absolute", left: 10, zIndex: 10 }}
                                        />
                                        <TextField.Input
                                            placeholder="Digite o seu nome"
                                            className="pl-10 flex-1"
                                            value={username}
                                            onFocus={() => setUsernameTouched(true)}
                                            onChangeText={setUsername}
                                            onBlur={() => setUsernameInvalid(validateUsername())}
                                        />
                                    </View>
                                    <TextField.ErrorMessage>{usernameError}</TextField.ErrorMessage>
                                </TextField>

                                {/* Email */}
                                <TextField
                                    isRequired
                                    isInvalid={emailInvalid && emailTouched}
                                >
                                    <TextField.Label>Email</TextField.Label>
                                    <View className="w-full flex-row items-center">
                                        <AtSign
                                            size={22}
                                            color={cores.foreground}
                                            style={{ position: "absolute", left: 10, zIndex: 10 }}
                                        />
                                        <TextField.Input
                                            placeholder="Digite o seu email"
                                            keyboardType="email-address"
                                            textContentType="emailAddress"
                                            autoCapitalize="none"
                                            className="pl-10 flex-1"
                                            value={email}
                                            onFocus={() => setEmailTouched(true)}
                                            onChangeText={setEmail}
                                            onBlur={() => setEmailInvalid(validateEmail())}
                                        />
                                    </View>
                                    <TextField.ErrorMessage>{emailError}</TextField.ErrorMessage>
                                </TextField>

                                {/* Telefone */}
                                <TextField>
                                    <TextField.Label>Telefone</TextField.Label>
                                    <View className="w-full flex-row items-center">
                                        <Phone
                                            size={22}
                                            color={cores.foreground}
                                            style={{ position: "absolute", left: 10, zIndex: 10 }}
                                        />
                                        <TextField.Input
                                            placeholder="Digite o seu telefone"
                                            keyboardType="phone-pad"
                                            className="pl-10 flex-1"
                                            value={telefone}
                                            onChangeText={setTelefone}
                                        />
                                    </View>
                                    <TextField.Description>Opcional</TextField.Description>
                                </TextField>

                                {/* Endereço */}
                                <TextField>
                                    <TextField.Label>Endereço</TextField.Label>
                                    <TextField.Input
                                        placeholder="Digite o seu endereço"
                                        className="flex-1"
                                        value={endereco}
                                        onChangeText={setEndereco}
                                        multiline
                                        numberOfLines={2}
                                    />
                                    <TextField.Description>Opcional</TextField.Description>
                                </TextField>
                            </View>
                        </ScrollView>
                    </ScrollShadow>

                    {/* Footer */}
                    <View className="flex flex-row gap-3 p-4 border-t border-surface">
                        <Button
                            variant="secondary"
                            className="flex-1"
                            onPress={handleClose}
                            isDisabled={isLoading}
                        >
                            <Button.Label>Cancelar</Button.Label>
                        </Button>
                        <Button
                            className="flex-1"
                            onPress={handleAtualizar}
                            isDisabled={
                                (usernameInvalid && usernameTouched) ||
                                (emailInvalid && emailTouched) ||
                                isLoading
                            }
                        >
                            {isLoading && <Spinner color="white" size="sm" />}
                            <Button.Label>Guardar</Button.Label>
                        </Button>
                    </View>
                </KeyboardAvoidingView>
            </Popover.Content>
        </Popover.Portal>
    </Popover>
    );
}
