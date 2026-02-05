import { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

export interface CardProdutoProps {
    documentId?: string;
    restauranteId?: string;
    nome?: string;
    preco?: number;
    rating?: number;
    imagem?: any;
    onPress?: () => void;
    onAdicionar?: () => void;
}

export interface CardRestauranteProps {
    documentId?: string;
    nome?: string;
    slogan?: string;
    localizacao?: string;
    rating?: number;
    logotipo?: any;
    onPress?: () => void;
}
export interface ShowComidasProps {
    onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
    onProductoPress?: (documentId: string) => void;
    onProductoAdicionar?: (produto: CardProdutoProps) => void;
    titulo?: string;
    produtos?: CardProdutoProps[]
}

export interface ShowRestauranteProps {
    titulo?: string;
    restaurantes?: CardRestauranteProps[];
    onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
    onRestaurantePress?: (restaurante: string) => void;
}

export interface RestauranteProps {
    documentId: string;
    nome: string;
    slogan: string;
    localizacao: string;
    rating: number;
    imagem?: any;
    logo?: any;
    telefone?: string;
    email?: string;
    latitude?: string;
    longitude?: string;
}

export interface ComidaProps {
    documentId?: string;
    nome?: string;
    descricao?: string;
    slogan?: string;
    preco?: number;
    rating?: number;
    imagem?: any;
    tempoEntrega?: number;
    entregaPreco?: number;
    restaurante?: CardRestauranteProps | null;
    produtosRelacionados?: CardProdutoProps[];
}

export interface Cardapio {
    documentId: string;
    nome: string;
    pratos?: CardProdutoProps[]
}

export interface BannersProps {
    documentId: string;
    restauranteId?: string;
    restauranteLogo?: any;
    imagem?: any;
}

export interface BannerCarouselProps {
    banners: BannersProps[];
    autoPlay?: boolean;
    autoPlayInterval?: number;
    onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
    onRestaurantePress?: (restauranteId: string) => void;
}


export type EstadoPedido =
  | 'pendente'
  | 'em preparação'
  | 'pronto'
  | 'a caminho'
  | 'entregue'
  | 'cancelado';

export type EstadoItem =
  | 'pendente'
  | 'em preparação'
  | 'pronto'
  | 'entregue'
  | 'em falta';

export interface CardProdutoProps {
  documentId?: string;
  nome?: string;
  preco?: number;
  rating?: number;
  imagem?: any;
}

export interface CardRestauranteProps {
  documentId?: string;
  nome?: string;
  slogan?: string;
  localizacao?: string;
  rating?: number;
  logotipo?: any;
}

export interface ItemPedidoProps {
  documentId: string;
  prato: CardProdutoProps;
  quantidade: number;
  estado: EstadoItem;
  subtotal: number;
}

export interface PedidoProps {
  documentId: string;
  restaurante: CardRestauranteProps | null;
  itens: ItemPedidoProps[];
  estado: EstadoPedido;
  total: number;
  submetido: boolean;
  valorEntrega: number;
  desconto: number;
  createdAt?: string;
}

export interface CarrinhoContextType {
  pedidos: PedidoProps[];
  loading: boolean;
  error: string | null;
  adicionarItem: (pratoId: string, restauranteId: string) => Promise<void>;
  removerItem: (itemId: string) => Promise<void>;
  atualizarQuantidade: (itemId: string, quantidade: number) => Promise<void>;
  submeterPedidos: (pedidoIds: string[]) => Promise<void>;
  recarregar: () => Promise<void>;
  apagarPedidoCompleto: (pedidoId: string) => Promise <void>
  
}
