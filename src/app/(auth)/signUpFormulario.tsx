import { AppText } from "@/src/components/app-text";
import { useAuth } from "@/src/config/AuthContext";
import { useColors } from "@/src/func/cores";
import { getErrorMessage, isEmpty, isValidEmail } from "@/src/func/utilitarios";
import * as Haptics from 'expo-haptics';
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Button, Checkbox, ScrollShadow, Spinner, TextField, useToast } from "heroui-native";
import { AtSign, Eye, EyeOff, Lock, User } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Image, KeyboardAvoidingView, ScrollView, View } from "react-native";

export default function SignUpFormulario() {
    const cores = useColors();
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [passwordVisibleConf, setPasswordVisibleConf] = useState(false);

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConf, setPasswordConf] = useState('');

    const [nameError, setNameError] = useState('');
    const [emailError, setEmailError] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [passwordConfError, setPasswordConfError] = useState('');

    const [nameInvalid, setNameInvalid] = useState(true);
    const [emailInvalid, setEmailInvalid] = useState(true);
    const [passwordInvalid, setPasswordInvalid] = useState(true);
    const [passwordConfInvalid, setPasswordConfInvalid] = useState(true);

    const [nameTouched, setNameTouched] = useState(false);
    const [emailTouched, setEmailTouched] = useState(false);
    const [passwordTouched, setPasswordTouched] = useState(false);
    const [passwordConfTouched, setPasswordConfTouched] = useState(false);
    const { registrar, loading } = useAuth();
    const auth = useAuth();


    const [isLoading, setIsLoading] = useState(false);


    const { toast } = useToast();

    const success_signup = () => {
        toast.show({
            variant: 'success',
            label: 'Registado com sucesso',
            description: 'Muito obrigado por se juntar a nós',
            icon: (
                <Image
                    source={require('@/assets/images/icons/success.png')}
                    style={{ width: 32, height: 32 }}
                />
            ),
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)

    }
    const error_signup = (discription: string) => {
        toast.show({
            variant: 'danger',
            label: 'Erro ao fazer login!',
            description: discription,
            icon: (
                <Image
                    source={require('@/assets/images/icons/error.png')}
                    style={{ width: 32, height: 32 }}
                />
            ),
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    }


    const validateName = (): boolean => {
        if (isEmpty(name)) {
            setNameError('O nome é obrigatório');
            return true;
        } else if (name.length < 2) {
            setNameError('Nome muito curto');
            return true;
        }
        setNameError('');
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

    const validatePassword = (): boolean => {
        if (isEmpty(password)) {
            setPasswordError('A senha é obrigatória');
            return true;
        } else if (password.length < 6) {
            setPasswordError('Mínimo 6 caracteres');
            return true;
        }
        setPasswordError('');
        return false;
    };

    const validatePasswordConf = (): boolean => {
        if (passwordConf !== password) {
            setPasswordConfError('As senhas não coincidem');
            return true;
        }
        setPasswordConfError('');
        return false;
    };

    const handleSignUp = async () => {
        console.log(auth)
        try {
            await registrar(name, email, password)
            router.replace('/(home)/(tabs)/explorar');
            success_signup()
            setName("")
            setEmail("")
            setPassword("")
            setPasswordConf("")
            setNameTouched(false)
            setEmailTouched(false)
            setPasswordTouched(false)
            setPasswordConfTouched(false)
        } catch (error) {
            error_signup(getErrorMessage(error))
        }

    }

    useEffect(() => {
        setNameInvalid(validateName());
    }, [name]);

    useEffect(() => {
        setEmailInvalid(validateEmail());
    }, [email]);

    useEffect(() => {
        setPasswordInvalid(validatePassword());
    }, [password]);

    useEffect(() => {
        setPasswordConfInvalid(validatePasswordConf());
    }, [passwordConf, password]);



    return (
        <KeyboardAvoidingView behavior="padding">
            <ScrollShadow LinearGradientComponent={LinearGradient}>
                <ScrollView showsVerticalScrollIndicator={false}>
                    <View className='flex gap-2'>
                        <TextField className='' isRequired isInvalid={nameInvalid && nameTouched}>
                            <TextField.Label>Username</TextField.Label>
                            <View className="w-full  flex-row items-center">
                                <User size={22} color={cores.foreground} style={{ position: "absolute", left: 10, zIndex: 10 }} />
                                <TextField.Input placeholder="Digite o seu nome de usuário" keyboardType="default" className="pl-10 flex-1"
                                    autoCapitalize="words"
                                    onFocus={() => {
                                        setNameTouched(true)
                                        setNameInvalid(validateName())
                                    }}
                                    value={name}
                                    onChangeText={(text) => {
                                        setName(text);
                                        setNameInvalid(validateName());
                                    }}
                                    onBlur={() => setNameInvalid(validateName())}
                                >
                                </TextField.Input>
                            </View>
                            <TextField.Description>Insira seu nome de usuário</TextField.Description>
                            <TextField.ErrorMessage>{nameError}</TextField.ErrorMessage>
                        </TextField>



                        <TextField className='' isRequired isInvalid={emailInvalid && emailTouched}>
                            <TextField.Label>Email</TextField.Label>
                            <View className="w-full  flex-row items-center">
                                <AtSign color={cores.foreground} size={22} style={{ position: "absolute", left: 10, zIndex: 10 }} />
                                <TextField.Input placeholder="Digite o seu email"
                                    keyboardType="email-address"
                                    textContentType="emailAddress"
                                    onFocus={() => {
                                        setEmailTouched(true)
                                        setEmailInvalid(validateEmail());
                                    }}
                                    className="pl-10 flex-1"
                                    value={email}
                                    autoCapitalize="words"
                                    onChangeText={(text) => {
                                        setEmail(text);
                                    }}
                                    onBlur={() => setEmailInvalid(validateEmail())}

                                >
                                </TextField.Input>
                            </View>

                            <TextField.Description>Insira email da sua conta</TextField.Description>
                            <TextField.ErrorMessage>{emailError}</TextField.ErrorMessage>
                        </TextField>


                        <TextField isRequired isInvalid={passwordInvalid && passwordTouched}>
                            <TextField.Label>Senha</TextField.Label>
                            <View className="w-full  flex-row items-center">
                                <Lock color={cores.foreground} size={22} style={{ position: "absolute", left: 10, zIndex: 10 }} />
                                <Button isIconOnly variant='ghost' size='sm' className='absolute right-3.5 z-10' onPress={() => setPasswordVisible(!passwordVisible)}>
                                    {passwordVisible ? <Eye color={cores.foreground} size={22} /> : <EyeOff color={cores.foreground} size={22} />}
                                </Button>
                                <TextField.Input placeholder="Digite sua senha"
                                    secureTextEntry={!passwordVisible}
                                    className='pl-10 pr-10 flex-1'
                                    textContentType="password"
                                    value={password}
                                    onFocus={() => {
                                        setPasswordTouched(true)
                                    }}
                                    onChangeText={(text) => {
                                        setPassword(text);
                                        setPasswordInvalid(validatePassword());
                                    }}
                                    onBlur={() => setPasswordInvalid(validatePassword())}
                                />
                            </View>
                            <TextField.Description>Deve ter pelo menos 6 caracteres</TextField.Description>
                            <TextField.ErrorMessage>{passwordError}</TextField.ErrorMessage>
                        </TextField>


                        <TextField isRequired isInvalid={passwordConfInvalid && passwordConfTouched}>
                            <TextField.Label>Confirme a senha</TextField.Label>
                            <View className="w-full  flex-row items-center">
                                <Lock color={cores.foreground} size={22} style={{ position: "absolute", left: 10, zIndex: 10 }} />
                                <Button isIconOnly variant='ghost' size='sm' className='absolute right-3.5 z-10' onPress={() => setPasswordVisibleConf(!passwordVisibleConf)}>
                                    {passwordVisibleConf ? <Eye color={cores.foreground} size={22} /> : <EyeOff color={cores.foreground} size={22} />}
                                </Button>
                                <TextField.Input placeholder="Digite sua senha"
                                    secureTextEntry={!passwordVisibleConf}
                                    className='pl-10 pr-10 flex-1'
                                    textContentType="password"
                                    value={passwordConf}
                                    onFocus={() => {
                                        setPasswordConfTouched(true)
                                    }}
                                    onChangeText={(text) => {
                                        setPasswordConf(text);
                                    }}
                                    onBlur={() => setPasswordConfInvalid(validatePasswordConf())}

                                />
                            </View>
                            <TextField.ErrorMessage>{passwordConfError}</TextField.ErrorMessage>

                        </TextField>

                    </View>
                    <View className='flex gap-3 mt-3'>
                        <View className='flex flex-row gap-2'>
                            <Checkbox>
                                <Checkbox.Indicator />
                            </Checkbox>
                            <AppText className='text-foreground'>
                                Lembrar-me
                            </AppText>
                        </View>
                        <Button
                            isDisabled={
                                nameInvalid ||
                                emailInvalid ||
                                passwordInvalid ||
                                passwordConfInvalid ||
                                isLoading
                            }
                            onPress={handleSignUp}
                        >
                            {
                                isLoading &&
                                <Spinner color="white"></Spinner>
                            }
                            <Button.Label>Criar conta</Button.Label>
                        </Button>
                    </View>



                </ScrollView>
            </ScrollShadow>
        </KeyboardAvoidingView>
    )
}