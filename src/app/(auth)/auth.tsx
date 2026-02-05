import { AppText } from '@/src/components/app-text';
import MarqueeCarousel, {
  type CardProps,
} from '@/src/components/showcases/onboarding/marquee-carousel';
import { ThemeToggle } from '@/src/components/theme-toggle';
import { useAppTheme } from '@/src/contexts/app-theme-context';
import { useColors } from '@/src/func/cores';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Button, Checkbox, cn, Dialog, Divider, FormField, Popover, ScrollShadow, Tabs, TextField } from 'heroui-native';
import { AtSign, Eye, EyeOff, Form, Headset, Lock, Phone, Settings } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Image, ImageBackground, Linking, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';
import LoginFormulario from './loginFormulario';
import SignUpFormulario from './signUpFormulario';
import { useAppSettings } from '@/src/helpers/hooks/useAppSettings';
import IPInput, { IPInputRef } from '@/src/components/inPutIP';
import { useAuth } from '@/src/config/AuthContext';

const AnimatedView = Animated.createAnimatedComponent(View);
const StyledFeather = withUniwind(Feather);







const cards: CardProps[] = [
  {
    title: 'Pizza calebreza',
    image:
      'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/images/heroui-native-example/showcase-onboarding-sneakers-1.png',
    liveCount: 23,
    category: 'Salgados',
    brands: 'Os melhores salgados',
  },
  {
    title: 'bolo de chocolate',
    image:
      'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/images/heroui-native-example/showcase-onboarding-fashion.png',
    liveCount: 45,
    category: 'doces',
    brands: 'Maison Orrix',
  },
  {
    title: 'Humburg',
    image:
      'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/images/heroui-native-example/showcase-onboarding-headphones.png',
    liveCount: 12,
    category: 'Salgados',
    brands: 'QuantaLabs',
  },
  {
    title: 'Frango',
    image:
      'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/images/heroui-native-example/showcase-onboarding-sneakers-2.png',
    liveCount: 8,
    category: 'Comidas',
    brands: 'CurioVault',
  },
];

const Auth = () => {
  const router = useRouter();

  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('entrar');
  const [servidorOnline, setServidorOnlie] = useState(true)
  const [ip, setIp] = useState("192.168.12.12")
  const [ipValido, setIpValido] = useState(true)
  const { logout } = useAuth();

  const handleIPChange = (newIP: string, valid: boolean) => {
    setIp(newIP);
    setIpValido(valid);
  };

  const { isDark } = useAppTheme();
  const cores = useColors();
  const ligar = (numero: string) => {
    Linking.openURL(`tel:${numero}`);
  };


  const enviarEmail = () => {
    const email = 'adilshaguala0@gmail.com';
    const subject = 'Ajuda com o aplicativo';
    const body = 'Olá, preciso de ajuda com...';

    const url = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    Linking.openURL(url);
  };
  const buscarCards = async () => { }
  const { settings, updateSetting, loading } = useAppSettings();

  useEffect(() => {



  }, [])

  return (
    <ImageBackground
      className="flex-1"
      source={isDark? require("@/assets/images/fundo-login-dark.png"): require("@/assets/images/fundo-login-light.png")}
      style={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 12,
      }}
    >

      <AnimatedView
        entering={FadeIn.duration(500)}
        className="px-4 flex-row justify-between"
      >
        <Popover>
          <Popover.Trigger asChild>
            <Button isIconOnly variant='secondary'>
              <Settings color={cores.foreground} />
            </Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Overlay className='bg-background/35' />
            <Popover.Content className='flex gap-3'>
              <View className='flex flex-row gap-2 mb-6'>
                <Settings color={cores.foreground} />
                <AppText className='text-xl text-foreground font-bold'>Definições de servidor</AppText>
              </View>
              <View className='flex flex-row items-center justify-between'>
                <AppText className='text-foreground font-semibold'>Tema</AppText>
                <ThemeToggle/>
              </View>
              <FormField isSelected={servidorOnline} onSelectedChange={setServidorOnlie}>
                <View className='flex flex-row items-center'>
                  <View className='flex flex-1'>
                    <FormField.Label>Servidor online</FormField.Label>
                    <FormField.Description>Liga-te ao servidor online. Se desativado, usa o servidor offline.</FormField.Description>
                  </View>
                  <FormField.Indicator />
                </View>
                <FormField.ErrorMessage></FormField.ErrorMessage>
              </FormField>
              {!servidorOnline && (
                <IPInput
                  label="Endereço IP do Servidor"
                  description="Configure o endereço Indereço do seu servidor"
                  onIPChange={handleIPChange}
                  isRequired
                />
              )

              }


              <Button size='sm' className='px-4' isDisabled={!ipValido}>
                <Button.Label>Guardar</Button.Label>
              </Button>
            </Popover.Content>
          </Popover.Portal>
        </Popover>



        <Image source={isDark? require("@/assets/images/logo-dark.png") : require("@/assets/images/logo-branca.png")} style={{
          height: 120,
          width: 145,
        }} />


        <Popover>
          <Popover.Trigger asChild>
            <Button isIconOnly variant='secondary'>
              <Headset color={cores.foreground}></Headset>
            </Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Overlay />
            <Popover.Content>
              <View className='flex gap-2'>
                <AppText className='text-foreground font-semibold'>Suporte</AppText>
                <Button size='sm' variant="tertiary" onPress={() => { ligar("846832744") }}>
                  <Phone color={cores.foreground} size={18} />
                  <Button.Label>Liga para nós</Button.Label>
                </Button>
                <Button size='sm' variant="tertiary" onPress={() => { enviarEmail() }}>
                  <AtSign color={cores.foreground} size={18} />
                  <Button.Label>Envie-nos um Email</Button.Label>
                </Button>

              </View>
            </Popover.Content>
          </Popover.Portal>
        </Popover>


      </AnimatedView>

      <MarqueeCarousel cards={cards} />

      <AnimatedView
        className="items-center gap-2 px-8 mb-8"
        entering={FadeInDown.delay(300).springify()}
      >

        <AppText className="text-3xl font-titulo text-foreground text-center">
          Bem vindo!
        </AppText>
        <AppText className="text-base text-center text-foreground/75">
          It's fast and simple, and we've got a few pointers to help you get
          started successfully.
        </AppText>
      </AnimatedView>


      <AnimatedView entering={FadeInDown.delay(400).springify()}>

        <Dialog>
          <Dialog.Trigger asChild>
            <Button
              onPress={() => {console.log('Next pressed')
                  logout()
              }}
              className="mx-8 rounded-full bg-[#f8dd00]"
              pressableFeedbackVariant="none"
            >
              <Button.Label className="text-lg font-semibold text-black">
                Começar
              </Button.Label>
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className='bg-zinc-900/50' />
            <KeyboardAvoidingView behavior="padding">
              <Dialog.Content className='bg-background'>
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <Tabs.List>
                    <Tabs.ScrollView>
                      <Tabs.Indicator />
                      <Tabs.Trigger value="entrar">
                        <Tabs.Label>Login</Tabs.Label>
                      </Tabs.Trigger>
                      <Tabs.Trigger value="register">
                        <Tabs.Label>Sign Up</Tabs.Label>
                      </Tabs.Trigger>
                    </Tabs.ScrollView>
                  </Tabs.List>
                  <Tabs.Content value='entrar' className='max-h-96'>
                    <LoginFormulario />
                  </Tabs.Content>
                  <Tabs.Content value='register'>
                    <SignUpFormulario />
                  </Tabs.Content>
                </Tabs>

              </Dialog.Content>
            </KeyboardAvoidingView>
          </Dialog.Portal>
        </Dialog>

      </AnimatedView>
    </ImageBackground>
  );
};

export default Auth;


