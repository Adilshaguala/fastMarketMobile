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
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';
import { CircleMinus, CirclePlus, Clock, Heart, Home, Share, Trash2, Truck } from 'lucide-react-native';
import ParallaxScrollView from '@/src/components/showcases/cooking-onboarding/parallax-scroll-view';
import { AppText } from '@/src/components/app-text';
import { ThemeToggle } from '@/src/components/theme-toggle';
import { useColors } from '@/src/func/cores';
import StarRating from '@/src/components/starRating';
import CardRestaurante from '@/src/components/CardRestaurante';
import CardComidas from '@/src/components/CardComidas';
import { useEffect, useMemo, useState } from 'react';
import { alternarLikePrato, buscarProdutoPorId, getCachedPrato, isLikedByUser } from '@/src/config/confStrapi';
import { ComidaProps } from '@/src/components/Props';
import { ScrollShadow } from 'heroui-native';
import { sharePrato } from '@/src/helpers/utils/share';
import { useCarrinho } from '@/src/contexts/carrinhoContext';
import { useAuth } from '@/src/config/AuthContext';
import { useFeedback } from '@/src/contexts/feedback-context';

const StyledAnimatedView = withUniwind(Animated.View);
const StyledFeather = withUniwind(Feather);

export default function PratoDetalhes() {
  const themeColorBackground = useThemeColor('background');
  const { documentId } = useLocalSearchParams<{ documentId: string }>();
  const { adicionarItem, atualizarQuantidade, removerItem, pedidos } = useCarrinho();
  const { user } = useAuth();
  const { success, danger } = useFeedback();

  const cores = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [isLoading, setIsLoading] = useState(true);
  const [isLikeLoading, setIsLikeLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [dados, setDados] = useState<ComidaProps | null>(null);
  const [produtoNaoEncontrado, setProdutoNaoEncontrado] = useState(false);

  // ✅ Busca a quantidade atual do item no carrinho
  const itemNoCarrinho = pedidos
    .flatMap(p => p.itens)
    .find(item => item.prato.documentId === documentId);

  const quantidadeAtual = itemNoCarrinho?.quantidade || 0;
  const likesDoPrato = useMemo(
    () => dados?.users_like ?? dados?.user_likes ?? [],
    [dados?.user_likes, dados?.users_like]
  );
  const pratoCurtido = useMemo(
    () => isLikedByUser(likesDoPrato, user),
    [likesDoPrato, user]
  );

  const carregarDadosComida = async (options?: { silent?: boolean }) => {
    try {
      if (!options?.silent) {
        setIsLoading(true);
      }
      const prato = await buscarProdutoPorId(documentId);
      console.log('Prato carregado:', prato);
      if (prato) {
        setDados(prato);
        setProdutoNaoEncontrado(false);
      } else if (!options?.silent) {
        setProdutoNaoEncontrado(true);
      }
    } catch (error) {
      if (!options?.silent) {
        setProdutoNaoEncontrado(true);
      }
      console.error('Erro ao carregar dados:', error);
    } finally {
      if (!options?.silent) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    let isMounted = true;
    (async () => {
      const cached = await getCachedPrato(documentId);
      if (cached && isMounted) {
        setDados(cached);
        setIsLoading(false);
      }
      await carregarDadosComida({ silent: !!cached });
    })();
    console.log(`id do prato adicionado ${documentId}`)
    return () => {
      isMounted = false;
    };
  }, [documentId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await carregarDadosComida();
    setRefreshing(false);
  };

  const handleAdicionar = () => {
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

    if (itemNoCarrinho) {
      const novaQuantidade = itemNoCarrinho.quantidade + 1;
      void atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
    } else {
      void adicionarItem(documentId, dados.restaurante.documentId, {
        nome: dados.nome,
        preco: dados.preco,
        imagem: dados.imagem,
      });
    }
  };

  const handleDiminuir = () => {
    if (!itemNoCarrinho) return;

    if (itemNoCarrinho.quantidade > 1) {
      const novaQuantidade = itemNoCarrinho.quantidade - 1;
      void atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
    } else {
      void removerItem(itemNoCarrinho.documentId);
    }
  };

  const handleAumentar = () => {
    if (!itemNoCarrinho) return;

    const novaQuantidade = itemNoCarrinho.quantidade + 1;
    void atualizarQuantidade(itemNoCarrinho.documentId, novaQuantidade);
  };

  const handleRemover = () => {
    if (!itemNoCarrinho) return;

    void removerItem(itemNoCarrinho.documentId);
  };

  const handleAlternarLike = async () => {
    if (!documentId || isLikeLoading) return;

    if (!user) {
      danger({
        label: 'Autenticacao necessaria',
        description: 'Inicie sessão para gerir favoritos.',
      });
      return;
    }

    const shouldLike = !pratoCurtido;
    setIsLikeLoading(true);
    try {
      const result = await alternarLikePrato(documentId, { shouldLike });
      setDados((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          user_likes: result.likes,
          users_like: result.likes,
        };
      });

      success({
        label: shouldLike ? 'Prato adicionado aos favoritos' : 'Prato removido dos favoritos',
        duration: 1800,
      });
    } catch (error: any) {
      console.error('Erro ao alternar like do prato:', error);
      danger({
        label: 'Erro ao atualizar favorito',
        description: 'Não foi possível atualizar o like do prato.',
      });
    } finally {
      setIsLikeLoading(false);
    }
  };

  const calcularTotal = () => {
    if (!dados?.preco) return '0.00';
    return (dados.preco * quantidadeAtual).toFixed(2);
  };

  if (produtoNaoEncontrado) {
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
            <Button
              size='sm'
              isIconOnly
              className='rounded-md dark:bg-black/0'
              variant='tertiary'
              onPress={() => router.push('/(home)/(tabs)/explorar')}
            >
              <Home color={cores.foreground} size={24} />
            </Button>
            <Button
              size='sm'
              isIconOnly
              className='rounded-md dark:bg-black/0'
              variant='tertiary'
              onPress={() => {
                if (!documentId) return;
                void sharePrato({
                  documentId,
                  nome: dados?.nome,
                  imagemUrl: dados?.imagem ?? null,
                });
              }}
            >
              <Share color={cores.foreground} size={24} />
            </Button>
            <Button
              size='sm'
              isIconOnly
              className='rounded-md dark:bg-black/0'
              variant='tertiary'
              onPress={handleAlternarLike}
              isDisabled={isLikeLoading}
            >
              {isLikeLoading ? (
                <Spinner size='sm' />
              ) : (
                <Heart
                  color={pratoCurtido ? cores.accent : cores.foreground}
                  fill={pratoCurtido ? cores.accent : 'transparent'}
                  size={24}
                />
              )}
            </Button>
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={cores.accent}
            colors={[cores.accent]}
            title="Atualizando prato..."
            titleColor={cores.foreground}
          />
        }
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
            <Pressable className="flex-row items-center mb-6" onPress={() => {
              {
                dados.restaurante &&
                  router.push(`/(home)/detalhesRestaurante.txs/${dados.restaurante.documentId}`);
              }
            }}>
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
                    router.push(`/(home)/detalhesRestaurante.txs/${dados.restaurante.documentId}`);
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
