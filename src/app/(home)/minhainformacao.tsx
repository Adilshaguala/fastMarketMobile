import { AppText } from "@/src/components/app-text";
import { ThemeToggle } from "@/src/components/theme-toggle";
import { useColor, useColors } from "@/src/func/cores";
import { Button, TextField, useFormField } from "heroui-native";
import { AtSign, Eye, EyeClosed, Ghost, Github, KeyIcon, User2 } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";

export default function MinhaInformacao() {
    const cores = useColors();
    const [visibilidadePalavraChave, setVisibilidadePalavraChave] = useState(false)
    const [nomeCompleto, setNomeCompleto] = useState("");
    const [userName, setUserName] = useState("");
    const [email, setEmail] = useState("");
    const [palavraPassse, setPalavraPasse] = useState("");
    const [ConfpalavraPassse, setConfPalavraPasse] = useState("");

    const isInvalidEmail =
        email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    return (
        <View className="flex flex-1 pt-10 bg-background p-2">
            <ThemeToggle />
            <View className="flex flex-1 gap-3">
                <TextField>
                    <TextField.Label>Nome</TextField.Label>
                    <TextField.Input placeholder="Nome completo" textContentType="name" value={nomeCompleto} onChangeText={setNomeCompleto}>
                        <TextField.InputStartContent>
                            <User2 color={cores.foreground} />
                        </TextField.InputStartContent>
                    </TextField.Input>
                    <TextField.Description>Insira o seu nome completo.</TextField.Description>
                </TextField>

                <TextField>
                    <TextField.Label>Nome de usuário</TextField.Label>
                    <TextField.Input placeholder="Nome de usuário" value={userName} onChangeText={setUserName}>
                        <TextField.InputStartContent>
                            <User2 color={cores.foreground} />
                        </TextField.InputStartContent>
                    </TextField.Input>
                    <TextField.Description>Esse nome será usado para identificar você no app.</TextField.Description>
                </TextField>

                <TextField isRequired isInvalid={isInvalidEmail}>
                    <TextField.Label>Email</TextField.Label>
                    <TextField.Input
                        placeholder="Insira o seu e-mail"
                        textContentType="emailAddress"
                        keyboardType="email-address"
                        value={email}
                        onChangeText={setEmail}
                    >
                        <TextField.InputStartContent>
                            <AtSign color={cores.foreground} />
                        </TextField.InputStartContent>
                    </TextField.Input>
                    <TextField.Description>Nunca vamos compartilhar seu e-mail.</TextField.Description>
                    <TextField.ErrorMessage>O e-mail não é válido. Ele deve conter @.</TextField.ErrorMessage>
                </TextField>


                <TextField >
                    <TextField.Label>Senha</TextField.Label>
                    <TextField.Input
                        placeholder="Insira uma senha"
                        secureTextEntry={!visibilidadePalavraChave}
                        textContentType="password"
                        value={palavraPassse}
                        onChangeText={setPalavraPasse}
                    >
                        <TextField.InputStartContent>
                            <KeyIcon color={cores.foreground} />
                        </TextField.InputStartContent>
                        <TextField.InputEndContent>
                            <Button isIconOnly size="sm" variant="ghost" onPress={() => { setVisibilidadePalavraChave(!visibilidadePalavraChave) }}>
                                {visibilidadePalavraChave ?
                                    <Eye color={cores.foreground} /> :
                                    <EyeClosed color={cores.foreground} />
                                }
                            </Button>
                        </TextField.InputEndContent>
                    </TextField.Input>
                    <TextField.Description>Crie uma senha forte e segura.</TextField.Description>
                </TextField>
                <TextField >
                    <TextField.Label>Confirmar senha</TextField.Label>
                    <TextField.Input
                        placeholder="Insira novamente sua senha"
                        secureTextEntry={!visibilidadePalavraChave}
                        textContentType="password"
                        value={ConfpalavraPassse}
                        onChangeText={setConfPalavraPasse}
                    >
                        <TextField.InputStartContent>
                            <KeyIcon color={cores.foreground} />
                        </TextField.InputStartContent>
                        <TextField.InputEndContent>
                            <Button isIconOnly size="sm" variant="ghost" onPress={() => { setVisibilidadePalavraChave(!visibilidadePalavraChave) }}>
                                {visibilidadePalavraChave ?
                                    <Eye color={cores.foreground} /> :
                                    <EyeClosed color={cores.foreground} />
                                }
                            </Button>
                        </TextField.InputEndContent>
                    </TextField.Input>
                    <TextField.Description>Confirme sua senha.</TextField.Description>
                </TextField>
            </View>
        </View>
    )
}
