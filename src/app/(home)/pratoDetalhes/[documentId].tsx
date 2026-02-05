import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Avatar,
  Button,
  Card,
  colorKit,
  Skeleton,
  Spinner,
  useThemeColor,
} from 'heroui-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';
import { CircleMinus, CirclePlus, Clock, Heart, Share, Trash2, Truck } from 'lucide-react-native';
import ParallaxScrollView from '@/src/components/showcases/cooking-onboarding/parallax-scroll-view';
import { AppText } from '@/src/components/app-text';
import { ThemeToggle } from '@/src/components/theme-toggle';
import { useColors } from '@/src/func/cores';
import StarRating from '@/src/components/starRating';
import CardRestaurante from '@/src/components/CardRestaurante';
import CardComidas from '@/src/components/CardComidas';
import { useEffect, useState } from 'react';
import { buscarProdutoPorId } from '@/src/config/confStrapi';
import { ComidaProps } from '@/src/components/Props';
import { ScrollShadow } from 'heroui-native';
import { useCarrinho } from '@/src/contexts/carrinhoContext';

const StyledAnimatedView = withUniwind(Animated.View);
const StyledFeather = withUniwind(Feather);

export default function PratoDetalhes() {
  const themeColorBackground = useThemeColor('background');
  const { documentId } = useLocalSearchParams<{ documentId: string }>();
  const { adicionarItem, atualizarQuantidade, removerItem, pedidos } = useCarrinho();

  const cores = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [dados, setDados] = useState<ComidaProps | null>(null);
  const [produtoNaoEncotrado, setProdutoNaoEncotrado] = useState(false);

  // ✅ Busca a quantidade atual do item no carrinho
  const itemNoCarrinho = pedidos
    .flatMap(p => p.itens)
    .find(item => item.prato.documentId === documentId);
  
  const quantidadeAtual = itemNoCarrinho?.quantidade || 0;

  const carregarDadosComida = async () => {
    try {
      setIsLoading(true);
      const prato = await buscarProdutoPorId(documentId);
      console.log('Prato carregado:', prato);
      setDados(prato);
      
      if (!prato) {
        setProdutoNaoEncotrado(true);
      }
    } catch (error) {
      setProdutoNaoEncotrado(true);
      console.error('Erro ao carregar dados:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    carregarDadosComida();
    console.log(`id do prato adicionado ${documentId}`)
  }, [documentId]);

  const handleAdicionar = async () => {
    console.log(`id do prato adicionado ${documentId}`)

    if (!documentId) {
      console.error('documentId não disponível');
      return;
    }

    if (!dados?.restaurante?.documentId) {
      console.error('restaurante.documentId não disponível. Dados do restaurante:', dados?.restaurante);
      return;
    }

    if (dados?.preco === undefined || dados?.preco === null) {
      console.error('Preço do prato não disponível');
      return;
    }

    try {
      setIsAdding(true);
      
      if (itemNoCarrinho) {
        // Se já existe, aumenta a quantidade
        const novaQuantidade = itemNoCarrinho.quantidade + 1;
        await atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
      } else {
        // Se não existe, adiciona ao carrinho
        await adicionarItem(documentId, dados.restaurante.documentId);
      }
    } catch (error) {
      console.error('Erro ao adicionar item:', error);
    } finally {
      setIsAdding(false);
    }
  };

  const handleDiminuir = async () => {
    if (!itemNoCarrinho) return;

    try {
      setIsAdding(true);
      
      if (itemNoCarrinho.quantidade > 1) {
        const novaQuantidade = itemNoCarrinho.quantidade - 1;
        await atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
      } else {
        await removerItem(itemNoCarrinho.documentId);
      }
    } catch (error) {
      console.error('Erro ao diminuir quantidade:', error);
    } finally {
      setIsAdding(false);
    }
  };

  const handleAumentar = async () => {
    if (!itemNoCarrinho) return;

    try {
      setIsAdding(true);
      const novaQuantidade = itemNoCarrinho.quantidade + 1;
      await atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
    } catch (error) {
      console.error('Erro ao aumentar quantidade:', error);
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemover = async () => {
    if (!itemNoCarrinho) return;

    try {
      setIsAdding(true);
      await removerItem(itemNoCarrinho.documentId);
    } catch (error) {
      console.error('Erro ao remover item:', error);
    } finally {
      setIsAdding(false);
    }
  };

  const calcularTotal = () => {
    if (!dados?.preco) return '0.00';
    return (dados.preco * quantidadeAtual).toFixed(2);
  };

  if (produtoNaoEncotrado) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-4">
        <AppText className="font-semibold text-xl text-center mb-4">
          Produto não encontrado
        </AppText>
        <Pressable
          className="bg-primaria p-3 rounded-full"
          onPress={router.back}
        >
          <AppText className="text-white font-quicksand-bold">Voltar</AppText>
        </Pressable>
      </View>
    );
  }

  return (
    <StyledAnimatedView
      entering={FadeIn.delay(300)}
      className="flex-1 bg-background"
    >
      {/* Top bar */}
      <View
        className="flex-row items-center justify-between absolute left-5 right-5 z-50"
        style={{ top: insets.top + 8 }}
      >
        <Pressable onPress={router.back}>
          <StyledFeather
            name="chevron-left"
            size={26}
            className="text-foreground"
          />
        </Pressable>
        {!isLoading && (
          <View className="flex-row gap-2 items-center">
            <Button size='sm' isIconOnly className='rounded-md dark:bg-black/0' variant='tertiary'>
              <Share color={cores.foreground} size={24} />
            </Button>
            <Button size='sm' isIconOnly className='rounded-md dark:bg-black/0' variant='tertiary'>
              <Heart color={cores.foreground} size={24} />
            </Button>
            <ThemeToggle />
          </View>
        )}
        {isLoading && (
          <View className='flex-row gap-2 items-center'>
            <Spinner size='lg' />
            <AppText className='text-foreground font-semibold'>A carregar</AppText>
          </View>
        )}
      </View>

      {/* Parallax scroll */}
      <ParallaxScrollView
        headerImage={
          isLoading ?
            <Skeleton isLoading={isLoading} style={styles.image} variant="shimmer" />
            :
            <Image
              source={dados?.imagem ? { uri: dados.imagem } : require('@/assets/images/nuggets.jpg')}
              style={styles.image}
            />
        }
        scrollEnabled={true}
      >
        <View className='mt-5 dark:p-0'>
          <Skeleton isLoading={isLoading} className='h-7 w-[200px] rounded-full' variant='pulse'>
            <AppText className="text-foreground text-3xl font-titulo mr-3 mb-2">
              {dados?.nome}
            </AppText>
          </Skeleton>
          <View className="flex flex-row items-center justify-between mb-2 gap-2">
            <View className="flex gap-2 flex-1">
              <Skeleton isLoading={isLoading} className='h-4 w-[160px] my-2 rounded-full' variant='pulse'>
                <AppText className="font-semibold dark:text-accent">
                  {dados?.slogan}
                </AppText>
              </Skeleton>
              <Skeleton isLoading={isLoading} className='h-4 w-[100px] my-2 rounded-full' variant='pulse'>
                <StarRating size={15} rating={dados?.rating || 0} color={cores.accent} />
              </Skeleton>
            </View>
            <View className="items-end gap-2">
              <Skeleton isLoading={isLoading} className='h-8 w-[70px] my-2 rounded-full' variant='pulse'>
                <View className="flex flex-row">
                  <AppText className="text-3xl font-grafite text-foreground">
                    {dados?.preco}{' '}
                  </AppText>
                  <AppText className="text-2xl font-grafite text-foreground">MZN</AppText>
                </View>
              </Skeleton>
            </View>
          </View>
        </View>

        <Skeleton isLoading={isLoading} className='h-7 w-[120px] my-2 rounded-full' variant='pulse'>
          {dados?.restaurante && (
            <Pressable className="flex-row items-center mb-6">
              <Avatar alt="restaurante" size="sm" className="size-6 border-foreground/20">
                <Avatar.Image
                  source={dados.restaurante.logotipo ? { uri: dados.restaurante.logotipo } : require("@/assets/images/restaurante.png")}
                />
                <Avatar.Fallback />
              </Avatar>
              <AppText className="text-sm text-foreground ml-2">
                {dados.restaurante.nome}
              </AppText>
              <View className="mt-0.5">
                <StyledFeather
                  name="chevron-right"
                  size={16}
                  className="text-foreground"
                />
              </View>
            </Pressable>
          )}
        </Skeleton>

        <Skeleton isLoading={isLoading} className='h-10 my-2 rounded-full' variant='pulse'>
          <Card className='flex flex-row justify-between items-center p-2 bg-accent/10 mb-4'>
            <View className='flex flex-row gap-1 items-center'>
              <Truck size={18} color={cores.accent} />
              <AppText className='text-[12px] text-accent'>
                <AppText className="text-secundaria font-semibold">
                  {dados?.entregaPreco === 0 ? 'Entrega grátis' : `Entrega: ${dados?.entregaPreco} MZN`}
                </AppText>
              </AppText>
            </View>
            <View className='flex flex-row gap-1 items-center'>
              <Clock size={18} color={cores.accent} />
              <AppText className='text-[12px] text-accent'>
                <AppText className="text-secundaria font-quicksand-bold font-medium">
                  {dados?.tempoEntrega ? `${dados?.tempoEntrega} - ${dados?.tempoEntrega + 10} min` : '30-40 min'}
                </AppText>
              </AppText>
            </View>
          </Card>
        </Skeleton>

        {/* Skeletons para descrição */}
        <Skeleton isLoading={isLoading} className='h-4 w-[260px] my-1 mt-4 rounded-full' variant='pulse' />
        <Skeleton isLoading={isLoading} className='h-4 w-[300px] my-1 rounded-full' variant='pulse' />
        <Skeleton isLoading={isLoading} className='h-4 w-[250px] my-1 rounded-full' variant='pulse' />
        <Skeleton isLoading={isLoading} className='h-4 w-[280px] my-1 rounded-full' variant='pulse' />
        <Skeleton isLoading={isLoading} className='h-4 w-[290px] my-1 rounded-full' variant='pulse' />

        {!isLoading && (
          <>
            <AppText className="text-foreground text-base font-medium">
              {dados?.descricao}
            </AppText>

            <View className='p-2 flex gap-2'>
              <AppText className='text-foreground font-semibold text-xl'>Produzido por</AppText>
              <CardRestaurante
                documentId={dados?.restaurante?.documentId}
                nome={dados?.restaurante?.nome}
                slogan={dados?.restaurante?.slogan}
                localizacao={dados?.restaurante?.localizacao}
                rating={dados?.restaurante?.rating}
                logotipo={dados?.restaurante?.logotipo}
                onPress={() => {
                  if (dados?.restaurante?.documentId) {
                    //router.push(`/(home)/detalhesRestaurante/${dados.restaurante.documentId}`);
                  }
                }}
              />
            </View>

            <View>
              <AppText className='text-xl font-semibold text-foreground'>Produtos Relacionados</AppText>
              <ScrollShadow LinearGradientComponent={LinearGradient} orientation='horizontal'>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className='mt-2 mb-4 px-2' contentContainerStyle={{ gap: 12 }}>
                  {dados?.produtosRelacionados?.map((produto) => (
                    <CardComidas
                      key={produto.documentId}
                      documentId={produto.documentId}
                      nome={produto.nome}
                      preco={produto.preco}
                      rating={produto.rating}
                      imagem={produto.imagem}
                      restauranteId={dados?.restaurante?.documentId}
                      onPress={() => {
                        if (produto.documentId) {
                          router.push(`/(home)/pratoDetalhes/${produto.documentId}`);
                        }
                      }}
                    />
                  ))}
                </ScrollView>
              </ScrollShadow>
            </View>
          </>
        )}
      </ParallaxScrollView>

      {/* Gradiente no topo */}
      <LinearGradient
        colors={[
          cores.background,
          colorKit.setAlpha(themeColorBackground, 0).hex(),
        ]}
        style={styles.topGradient}
      />

      {/* ✅ Barra de ações do carrinho */}
      {!isLoading && (
        <View className='flex flex-row items-center p-2 py-3 gap-2 bg-background border-t border-surface'>
          {quantidadeAtual > 0 ? (
            <>
              {/* Controles de quantidade */}
              <View className="flex flex-row gap-2 items-center">
                <Button 
                  isIconOnly 
                  variant="ghost" 
                  onPress={handleDiminuir}
                  isDisabled={isAdding}
                >
                  <CircleMinus color={cores.foreground} size={30} />
                </Button>
                <AppText className="font-semibold text-foreground text-lg min-w-[30px] text-center">
                  {quantidadeAtual}
                </AppText>
                <Button 
                  isIconOnly 
                  variant="ghost" 
                  onPress={handleAumentar}
                  isDisabled={isAdding}
                >
                  <CirclePlus color={cores.foreground} size={30} />
                </Button>
              </View>

              {/* Botão adicionar */}


              {/* Botão remover */}
              <Button 
                variant="danger-soft" 
                className="bg-danger-soft" 
                size="md"
                onPress={handleRemover}
                isDisabled={isAdding}
              >
                <Trash2 color={cores.danger} size={20} />
                <Button.Label>Remover</Button.Label>
              </Button>
            </>
          ) : (
            <>
              {/* Botão simples quando não há item no carrinho */}
              <Button 
                size='md' 
                className='flex flex-1' 
                onPress={handleAdicionar}
                isDisabled={isAdding}
              >
                <Button.Label>
                  Adicionar ao Carrinho ({dados?.preco} MZN)
                </Button.Label>
              </Button>
            </>
          )}
        </View>
      )}
    </StyledAnimatedView>
  );
}

const styles = StyleSheet.create({
  image: {
    flex: 1,
  },
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 130,
    pointerEvents: 'none',
  },
});