import { AppText } from "@/src/components/app-text";
import { useAuth } from "@/src/config/AuthContext";
import { useColors } from "@/src/func/cores";
import { getErrorMessage, isEmpty, isValidEmail } from "@/src/func/utilitarios";
import { router } from "expo-router";
import { Button, Checkbox, Spinner, TextField } from "heroui-native";
import { AtSign, Eye, EyeOff, Lock } from "lucide-react-native";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, View } from "react-native";
import { useFeedback } from "@/src/contexts/feedback-context";

type LoginFormularioProps = {
    onSuccess?: () => void;
};

export default function LoginFormulario({ onSuccess }: LoginFormularioProps) {
    const cores = useColors();

    const [passwordVisibleLogin, setPasswordVisibleLogin] = useState(false);
    const [emailIsValide, setEmailIsValid] = useState(false);
    const [emailError, setEmailError] = useState("");
    const { login } = useAuth();

    const [passwordIsValide, setPasswordlIsValid] = useState(false);
    const [passwordError, setPasswordError] = useState("");


    const [remember, setRemember] = useState(true)
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { success, danger } = useFeedback();


    const [isLoading, setIsLoading] = useState(false)

    const [emailTouched, setEmailTouched] = useState(false)
    const [passwordTouched, setPassworTouched] = useState(false)




    const success_login = () => {
        success({
            label: 'Login realizado com sucesso!',
        });

    }
    const error_login = (discription: string) => {
        danger({
            label: 'Erro ao fazer login!',
            description: discription,
        });
    }

    const FormValidation = (): boolean => {
        let _email = true
        let _password = true
        if (validateEmail()) {
            setEmailIsValid(true)
            _email = false
        }
        if (validatePassword()) {
            setPasswordlIsValid(true)
            _password = false
        }
        return (_email && _password)
    }


    const handleLogin = async () => {
        if (FormValidation()) {
            try {
                setIsLoading(true)
                await login(email, password);
                onSuccess?.();
                success_login()
                router.replace('/(home)/(tabs)/explorar');
            }
            catch (error) {
                error_login(getErrorMessage(error))
            }
            finally {
                setIsLoading(false)
            }
        }
    }

    const validateEmail = (): boolean => {
        if (isEmpty(email)) {
            setEmailError('O email é obrigatório');
            return true;
        } else if (!isValidEmail(email)) {
            setEmailError('Email inválido');
            return true;
        } else {
            setEmailError('');
        }
        return false



    };
    const validatePassword = (): boolean => {
        if (isEmpty(password)) {
            setPasswordError('A senha é obrigatória');
            return true
        } else {
            setPasswordError('');
        }
        return false;
    }


    useEffect(() => {
        setEmailIsValid(validateEmail());
    }, [email]);

    useEffect(() => {
        setPasswordlIsValid(validatePassword());
    }, [password]);




    return (
        <KeyboardAvoidingView behavior="padding">
            <View className='flex gap-2'>
                <TextField className='' isRequired isInvalid={emailIsValide && emailTouched}>
                    <TextField.Label>Email</TextField.Label>
                    <View className="w-full  flex-row items-center">
                        <AtSign color={cores.foreground} size={22} style={{ position: "absolute", left: 10, zIndex: 10 }} />
                        <TextField.Input className='pl-10 flex-1' placeholder="Digite o seu email" textContentType="emailAddress" autoCapitalize="words" keyboardType="email-address"
                            value={email}
                            onChangeText={(text) => {
                                setEmail(text)
                            }}
                            onFocus={() => { setEmailTouched(true) }}
                            onBlur={() => setEmailIsValid(validateEmail())} />
                    </View>
                    <TextField.Description>Insira o e-mail da sua conta</TextField.Description>
                    <TextField.ErrorMessage>{emailError}</TextField.ErrorMessage>
                </TextField>

                <TextField isRequired isInvalid={passwordIsValide && passwordTouched}>
                    <TextField.Label>Senha</TextField.Label>
                    <View className="w-full  flex-row items-center">
                        <Lock color={cores.foreground} size={22} style={{ position: "absolute", left: 10, zIndex: 10 }} />
                        <Button isIconOnly variant='ghost' size='sm' className='absolute right-3.5 z-10' onPress={() => setPasswordVisibleLogin(!passwordVisibleLogin)}>
                            {passwordVisibleLogin ? <Eye color={cores.foreground} size={22} /> : <EyeOff color={cores.foreground} size={22} />}
                        </Button>
                        <TextField.Input placeholder="Digite sua senha" secureTextEntry={!passwordVisibleLogin}
                            className='pl-10 pr-10 flex-1'
                            value={password}
                            onChangeText={(text) => {
                                setPassword(text)
                            }
                            }
                            onFocus={() => { setPassworTouched(true) }}
                            onBlur={() => { setPasswordlIsValid(validatePassword()) }}
                        />

                    </View>
                    <TextField.ErrorMessage>{passwordError}</TextField.ErrorMessage>
                </TextField>



            </View>
            <View className='flex gap-3 mt-3'>
                <View className='flex items-center justify-between flex-row'>
                    <View className='flex flex-row gap-2'>
                        <Checkbox isSelected={remember} onSelectedChange={setRemember}>
                            <Checkbox.Indicator />
                        </Checkbox>
                        <AppText className='text-foreground'>
                            Lembrar-me
                        </AppText>
                    </View>
                    <Button size='sm' variant='ghost' className='p-0'>
                        <Button.Label className='text-[12px] text-accent'>Esqueci minha senha</Button.Label>
                    </Button>

                </View>

                <Button onPress={() => {
                    handleLogin();
                }}
                    isDisabled={emailIsValide || passwordIsValide || isLoading}
                    pressableFeedbackVariant="ripple"

                >
                    {
                        isLoading &&
                        <Spinner color="white"></Spinner>
                    }
                    <Button.Label>Entrar</Button.Label>
                </Button>

            </View>
        </KeyboardAvoidingView>

    )
}
