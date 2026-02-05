import { BannersProps, Cardapio, CardRestauranteProps, ComidaProps, PedidoProps, RestauranteProps } from "@/src/components/Props";
import * as SecureStore from 'expo-secure-store';
//import qs from "qs";
export const servidorOnline = "https://google.com"

const STRAPI_URL = "http://192.168.135.107:1337";


async function getUserToken() {
    try {
        const token = await SecureStore.getItemAsync('userToken');
        return token;
    } catch (error) {
        return null;
    }
}

async function fetchWithTimeout(
    url: string,
    options: RequestInit = {},
    timeout = 10000
) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);

    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal,
        });
        return response;
    } catch (error: any) {
        if (error.name === 'AbortError') {
            throw new Error('Tempo de conexão excedido. Verifique a sua internet.');
        }
        throw new Error('Erro de conexão com o servidor.');
    } finally {
        clearTimeout(id);
    }
}

async function fetchStrapi(endpoint: string, options: any = {}) {
    const url = `${STRAPI_URL}/api${endpoint}`;
    const userToken = await getUserToken();
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userToken}`,
        },
    };

    try {
        const response = await fetchWithTimeout(
            url,
            { ...defaultOptions, ...options },
            10000 // timeout global
        );

        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        throw error;
    }
}

/**
 * Testa se o servidor Strapi está online
 */
export async function testarConexaoServidor(
    timeoutMs: number = 5000
): Promise<boolean> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(`${STRAPI_URL}/api/health`, {
            method: 'GET',
            signal: controller.signal,
        });

        clearTimeout(timeout);

        return response.ok;
    } catch {
        clearTimeout(timeout);
        return false;
    }
}


// ============= AUTENTICAÇÃO =============

export async function login_(email: string, password: string) {
    try {
        const response = await fetch(`${STRAPI_URL}/api/auth/local`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                identifier: email,
                password: password,
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Credenciais inválidas');
        }

        const data = await response.json();

        // Guardar token e dados do usuário no SecureStore
        await SecureStore.setItemAsync('userToken', data.jwt);
        await SecureStore.setItemAsync('userData', JSON.stringify(data.user));

        return data; // { jwt, user }
    } catch (error) {
        throw error;
    }
}
export async function login(email: string, password: string) {
    try {
        const response = await fetchWithTimeout(
            `${STRAPI_URL}/api/auth/local`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identifier: email,
                    password,
                }),
            },
            10000
        );

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Credenciais inválidas');
        }

        const data = await response.json();

        await SecureStore.setItemAsync('userToken', data.jwt);
        await SecureStore.setItemAsync('userData', JSON.stringify(data.user));

        return data;
    } catch (error) {
        throw error;
    }
}


export async function registrar(username: string, email: string, password: string) {
    try {
        const response = await fetch(`${STRAPI_URL}/api/auth/local/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                username,
                email,
                password,
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Erro ao registrar usuário');
        }

        const data = await response.json();

        // Guardar token e dados do usuário no SecureStore
        await SecureStore.setItemAsync('userToken', data.jwt);
        await SecureStore.setItemAsync('userData', JSON.stringify(data.user));

        return data; // { jwt, user }
    } catch (error) {
        console.error('Erro ao registrar:', error);
        throw error;
    }
}













// ============= PERFIL =============

export async function atualizarPerfil(userId: string, userData: {
    username?: string;
    email?: string;
    telefone?: string;
    endereco?: string;
}) {
    try {
        const data = await fetchStrapi(`/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(userData),
        });

        // Atualiza os dados no SecureStore
        await SecureStore.setItemAsync('userData', JSON.stringify(data));

        return data;
    } catch (error) {
        console.error('Erro ao atualizar perfil:', error);
        throw error;
    }
}

export async function atualizarPerfilComImagem(userId: string, userData: any, imagemUri?: string) {
    try {
        let avatarId = null;

        // Se houver imagem, faz upload primeiro
        if (imagemUri) {
            const formData = new FormData();
            const filename = imagemUri.split('/').pop();
            const match = /\.(\w+)$/.exec(filename || '');
            const type = match ? `image/${match[1]}` : 'image/jpeg';

            formData.append('files', {
                uri: imagemUri,
                name: filename,
                type,
            } as any);

            const uploadedImage = await uploadImagem(formData);
            avatarId = uploadedImage.id;
        }

        // Atualiza o perfil
        const profileData = {
            ...userData,
            ...(avatarId && { avatar: avatarId })
        };

        const data = await atualizarPerfil(userId, profileData);
        return data;
    } catch (error) {
        console.error('Erro ao atualizar perfil com imagem:', error);
        throw error;
    }
}















export async function logout() {
    try {
        await SecureStore.deleteItemAsync('userToken');
        await SecureStore.deleteItemAsync('userData');
    } catch (error) {
        console.error('Erro ao fazer logout:', error);
        throw error;
    }
}

export async function isAuthenticated() {
    const token = await SecureStore.getItemAsync('userToken');
    return !!token;
}

export async function getUserData() {
    try {
        const userData = await SecureStore.getItemAsync('userData');
        return userData ? JSON.parse(userData) : null;
    } catch (error) {
        console.error('Erro ao obter dados do usuário:', error);
        return null;
    }
}

// ============= RESTAURANTES =============

export async function buscarRestaurantesPopulated() {
    try {
        const data = await fetchStrapi('/restaurantes?populate=*');
        return data.data;
    } catch (error) {
        console.error('Erro ao buscar restaurantes:', error);
        return [];
    }
}

export async function _buscarRestaurantes() {
    try {
        const data = await fetchStrapi('/restaurantes');
        return data.data;
    } catch (error) {
        console.error('Erro ao buscar restaurantes:', error);
        return [];
    }
}

export async function buscaCardRestaurantes(): Promise<CardRestauranteProps[] | null> {
    try {
        const data = await fetchStrapi(`/restaurantes?fields=documentId,nome,slogan,localizacao,rating&populate[logotipo][fields]=url`)
        const restaurantes: CardRestauranteProps[] = data.data.map((item: any) => {
            return {
                documentId: item.documentId,
                nome: item.nome,
                slogan: item.slogan,
                localizacao: item.localizacao,
                rating: item.rating,
                logotipo: item.logotipo?.url ? `${STRAPI_URL}${item.logotipo.url}` : null
            }
        })
        return restaurantes

    } catch (error) {
        return null
    }
}



export async function buscaCardRestaurantesPaginado({ pageSize, page }: pagination): Promise<CardRestauranteProps[] | null> {
    try {
        const data = await fetchStrapi(`/restaurantes?fields=documentId,nome,slogan,localizacao,rating&populate[logotipo][fields]=url&pagination[page]=${page}&pagination[pageSize]=${pageSize}`)
        const restaurantes: CardRestauranteProps[] = data.data.map((item: any) => {
            return {
                documentId: item.documentId,
                nome: item.nome,
                slogan: item.slogan,
                localizacao: item.localizacao,
                rating: item.rating,
                logotipo: item.logotipo?.url ? `${STRAPI_URL}${item.logotipo.url}` : null
            }
        })
        return restaurantes

    } catch (error) {
        return null
    }
}

export async function buscarRestaurantePorId(id: string): Promise<RestauranteProps | null> {
    try {
        const dados = await fetchStrapi(`/restaurantes/${id}?populate[logotipo][fields]=url&populate[fundo][fields]=url`)
        const restaurante: RestauranteProps = {
            documentId: dados.data.documentId,
            nome: dados.data.nome,
            slogan: dados.data.slogan,
            localizacao: dados.data.localizacao,
            rating: dados.data.rating,
            logo: dados.data.logotipo?.url
                ? { uri: `${STRAPI_URL}${dados.data.logotipo.url}` }
                : null,
            imagem: dados.data.fundo?.url
                ? { uri: `${STRAPI_URL}${dados.data.fundo.url}` }
                : null,
            telefone: dados.data.telefone,
            email: dados.data.email,
            latitude: dados.data.latitude,
            longitude: dados.data.longitude
        }
        return restaurante

    } catch (error) {
        console.log(error)
        return null
    }

}





export async function _buscarRestaurantePorId(id: string) {
    try {
        const data = await fetchStrapi(`/restaurantes/${id}?populate=*`);
        return data.data;
    } catch (error) {
        console.error('Erro ao buscar restaurante:', error);
        return null;
    }
}




export async function buscarRestaurantesPorCategoria(categoria: string) {
    try {
        const data = await fetchStrapi(`/restaurantes?filters[categoria][$eq]=${categoria}&populate=*`);
        return data.data;
    } catch (error) {
        console.error('Erro ao buscar restaurantes por categoria:', error);
        return [];
    }
}

// ============= PRODUTOS =============

export async function _buscarProdutos() {
    try {
        const data = await fetchStrapi('/pratos?populate=*');
        return data.data;
    } catch (error) {
        console.error('Erro ao buscar produtos:', error);
        return [];
    }
}

export async function buscarProdutos(): Promise<ComidaProps[]> {
    try {
        const data = await fetchStrapi('/pratos?populate=*');

        const produtos: ComidaProps[] = data.data.map((item: any) => {

            return {
                documentId: item.documentId,
                nome: item.nome,
                descricao: item.descricao,
                slogan: item.slogan,
                preco: item.preco,
                rating: item.rating,
                tempoEntrega: item.tempoEntrega,
                entregaPreco: item.precoEntrega,
                imagem: item.imagem.large,
                restaurante: null,
                produtosRelacionados: [],
            };
        });

        return produtos;

    } catch (error) {
        console.error('Erro ao buscar produtos:', error);
        return [];
    }
}


export async function buscarProdutoPorId(id: string): Promise<ComidaProps | null> {
    try {
        const data = await fetchStrapi(
            `/pratos/${id}?populate[imagem][fields]=url&populate[categorias][populate][pratos][populate][imagem][fields]=url&populate[restaurante][fields]=documentId,nome,slogan,localizacao,rating&populate[restaurante][populate][logotipo][fields]=url,name,alternativeText`
        );

        if (!data?.data) return null;

        const item = data.data;

        const restaurante = item.restaurante
            ? {
                documentId: item.restaurante.documentId,
                nome: item.restaurante.nome,
                slogan: item.restaurante.slogan,
                localizacao: item.restaurante.localizacao,
                rating: item.restaurante.rating,
                logotipo: item.restaurante?.logotipo?.url
                    ? `${STRAPI_URL}${item.restaurante.logotipo.url}`
                    : null,
            }
            : null;


        const relacionados =
            item.categorias
                ?.flatMap((cat: any) => cat.pratos || [])
                .filter((prato: any) => prato.documentId !== item.documentId)
                .map((prato: any) => ({
                    documentId: prato.documentId,
                    nome: prato.nome,
                    descricao: prato.descricao,
                    preco: prato.preco,
                    rating: prato.rating,
                    imagem: prato.imagem?.url ? `${STRAPI_URL}${prato.imagem.url}` : null,
                    slogan: prato.slogan,
                })) || [];


        const produto: ComidaProps = {
            documentId: item.documentId,
            nome: item.nome,
            descricao: item.descricao,
            slogan: item.slogan,
            preco: item.preco,
            rating: item.rating,
            tempoEntrega: item.tempoEntrega,
            entregaPreco: item.precoEntrega,

            imagem: item.imagem?.url
                ? `${STRAPI_URL}${item.imagem.url}`
                : null,

            restaurante,
            produtosRelacionados: relacionados,
        };

        return produto;

    } catch (error) {
        console.error("Erro ao buscar produto por ID:", error);
        return null;
    }
}
interface pagination {
    pageSize?: number
    page?: number
}


export async function buscarProdutosParaCardPaginado({ pageSize, page }: pagination) {
    try {
        const data = await fetchStrapi(
            `/pratos?fields=documentId,nome,preco,rating&populate[imagem][fields]=url&populate[restaurante][fields]=documentId&pagination[page]=${page}&pagination[pageSize]=${pageSize}`
        );
        console.log("===========================================================")
        console.log(data)

        const produtos = data.data.map((item: any) => ({
            documentId: item.documentId,
            restauranteId: item.restaurante?.documentId,
            nome: item.nome,
            preco: item.preco,
            rating: item.rating,
            imagem: item.imagem?.url
                ? `${STRAPI_URL}${item.imagem.url}`
                : null,
        }));

        return produtos;

    } catch (error) {
        console.error('Erro ao buscar produtos para card:', error);
        return [];
    }
}

export async function buscarProdutosParaCard() {
    try {
        const data = await fetchStrapi(
            `/pratos?fields=documentId,nome,preco,rating&populate[imagem][fields]=url`
        );

        const produtos = data.data.map((item: any) => ({
            documentId: item.documentId,
            nome: item.nome,
            preco: item.preco,
            rating: item.rating,
            imagem: item.imagem?.url
                ? `${STRAPI_URL}${item.imagem.url}`
                : null,
        }));

        return produtos;

    } catch (error) {
        console.error('Erro ao buscar produtos para card:', error);
        return [];
    }
}



export async function buscarCardapiosPorRestauranteId(restauranteId: string): Promise<Cardapio[]> {
    try {
        const data = await fetchStrapi(
            `/cardapios?filters[restaurante][documentId][$eq]=${restauranteId}&populate[pratos][populate][imagem][fields]=url`
        );
        //console.log("dados======================================================**=================")

        const cardapios: Cardapio[] = data.data.map((cardapio: any) => ({
            documentId: cardapio.documentId,
            nome: cardapio.nome,
            pratos: cardapio.pratos?.map((prato: any) => ({
                documentId: prato.documentId,
                nome: prato.nome,
                preco: prato.preco,
                rating: prato.rating,
                imagem: prato.imagem?.url
                    ? `${STRAPI_URL}${prato.imagem.url}`
                    : null,
            })) || []
        }));
        //console.log(cardapios[0])
        return cardapios;

    } catch (error) {
        console.error('Erro ao buscar cardápios do restaurante:', error);
        return [];
    }
}

/**export interface BannersProps {
  documentId: string;
  restauranteId?: string;
  restauranteLogo?: any;
  imagem?: any;
} */



















export interface CriarPedidoParams {
    userId: string;
    restauranteId: string;
    valorEntrega?: number;
    desconto?: number;
}

export interface AdicionarItemParams {
    pedidoId: string;
    pratoId: string;
    quantidade: number;
    subtotal: number;
}

// Criar novo pedido
export async function criarPedido(params: CriarPedidoParams) {
    try {
        const data = await fetchStrapi('/pedidos', {
            method: 'POST',
            body: JSON.stringify({
                data: {
                    user: params.userId,
                    restaurante: params.restauranteId,
                    estado: 'pendente',
                    submetido: false,
                    total: 0,
                    valorEntrega: params.valorEntrega || 0,
                    desconto: params.desconto || 0,
                }
            }),
        });
        return data.data;
    } catch (error) {
        console.error('Erro ao criar pedido:', error);
        throw error;
    }
}

// Adicionar item ao pedido
export async function adicionarItemPedido(params: AdicionarItemParams) {
    try {
        const data = await fetchStrapi('/item-pedidos', {
            method: 'POST',
            body: JSON.stringify({
                data: {
                    pedido: params.pedidoId,
                    prato: params.pratoId,
                    quantidade: params.quantidade,
                    subtotal: params.subtotal,
                    estado: 'pendente',
                }
            }),
        });
        return data.data;
    } catch (error) {
        console.error('Erro ao adicionar item:', error);
        throw error;
    }
}

// Atualizar quantidade de item
export async function atualizarQuantidadeItem(itemId: string, quantidade: number, subtotal: number) {
    try {
        const data = await fetchStrapi(`/item-pedidos/${itemId}`, {
            method: 'PUT',
            body: JSON.stringify({
                data: { quantidade, subtotal }
            }),
        });
        return data.data;
    } catch (error) {
        console.error('Erro ao atualizar item:', error);
        throw error;
    }
}

// Remover item do pedido
export async function removerItemPedido(itemId: string) {
    try {
        await fetchStrapi(`/item-pedidos/${itemId}`, {
            method: 'DELETE',
        });
        return true;
    } catch (error) {
        console.error('Erro ao remover item:', error);
        throw error;
    }
}

// ✅ NOVA FUNÇÃO: Apagar pedido completamente
export async function apagarPedido(pedidoId: string) {
    try {
        await fetchStrapi(`/pedidos/${pedidoId}`, {
            method: 'DELETE',
        });
        return true;
    } catch (error) {
        console.error('Erro ao apagar pedido:', error);
        throw error;
    }
}

// Submeter pedido (finalizar carrinho)
export async function submeterPedido(pedidoId: string, total: number) {
    try {
        const data = await fetchStrapi(`/pedidos/${pedidoId}`, {
            method: 'PUT',
            body: JSON.stringify({
                data: {
                    submetido: true,
                    total: total,
                    estado: 'pendente',
                }
            }),
        });
        return data.data;
    } catch (error) {
        console.error('Erro ao submeter pedido:', error);
        throw error;
    }
}

// Atualizar estado do pedido
export async function atualizarEstadoPedido(
    pedidoId: string,
    estado: 'pendente' | 'em preparação' | 'pronto' | 'a caminho' | 'entregue' | 'cancelado'
) {
    try {
        const data = await fetchStrapi(`/pedidos/${pedidoId}`, {
            method: 'PUT',
            body: JSON.stringify({
                data: { estado }
            }),
        });
        return data.data;
    } catch (error) {
        console.error('Erro ao atualizar estado:', error);
        throw error;
    }
}

// Cancelar pedido
export async function cancelarPedido(pedidoId: string) {
    return atualizarEstadoPedido(pedidoId, 'cancelado');
}

// ✅ NOVA FUNÇÃO: Buscar TODOS os pedidos ativos do usuário
export async function buscarTodosPedidosAtivos(userId: string): Promise<PedidoProps[]> {
    try {
        const data = await fetchStrapi(
            `/pedidos?filters[user][id][$eq]=${userId}&filters[submetido][$eq]=false&populate[item_pedidos][populate][prato][populate][imagem][fields]=url&populate[restaurante][populate][logotipo][fields]=url`
        );

        if (!data.data || data.data.length === 0) return [];

        // ✅ Retornar TODOS os pedidos, não apenas o primeiro
        return data.data.map(mapearPedido);
    } catch (error) {
        console.error('Erro ao buscar pedidos ativos:', error);
        return [];
    }
}

// Buscar pedido ativo (carrinho) do usuário - mantido para compatibilidade
export async function buscarCarrinhoAtivo(userId: string): Promise<PedidoProps | null> {
    try {
        const data = await fetchStrapi(
            `/pedidos?filters[user][id][$eq]=${userId}&filters[submetido][$eq]=false&populate[item_pedidos][populate][prato][populate][imagem][fields]=url&populate[restaurante][populate][logotipo][fields]=url`
        );

        if (!data.data || data.data.length === 0) return null;

        const pedido = data.data[0];
        return mapearPedido(pedido);
    } catch (error) {
        console.error('Erro ao buscar carrinho:', error);
        return null;
    }
}

// Buscar histórico de pedidos do usuário
export async function buscarHistoricoPedidos(userId: string): Promise<PedidoProps[]> {
    try {
        const data = await fetchStrapi(
            `/pedidos?filters[user][id][$eq]=${userId}&filters[submetido][$eq]=true&sort=createdAt:desc&populate[item_pedidos][populate][prato][populate][imagem][fields]=url&populate[restaurante][populate][logotipo][fields]=url`
        );

        return data.data.map(mapearPedido);
    } catch (error) {
        console.error('Erro ao buscar histórico:', error);
        return [];
    }
}

// Buscar pedido por ID
export async function buscarPedidoPorId(pedidoId: string): Promise<PedidoProps | null> {
    try {
        const data = await fetchStrapi(
            `/pedidos/${pedidoId}?populate[item_pedidos][populate][prato][populate][imagem][fields]=url&populate[restaurante][populate][logotipo][fields]=url`
        );

        if (!data.data) return null;
        return mapearPedido(data.data);
    } catch (error) {
        console.error('Erro ao buscar pedido:', error);
        return null;
    }
}

// Função auxiliar para mapear pedido
function mapearPedido(pedido: any): PedidoProps {
    return {
        documentId: pedido.documentId,
        restaurante: pedido.restaurante ? {
            documentId: pedido.restaurante.documentId,
            nome: pedido.restaurante.nome,
            slogan: pedido.restaurante.slogan,
            localizacao: pedido.restaurante.localizacao,
            rating: pedido.restaurante.rating,
            logotipo: pedido.restaurante.logotipo?.url
                ? `${STRAPI_URL}${pedido.restaurante.logotipo.url}`
                : null,
        } : null,
        itens: pedido.item_pedidos?.map((item: any) => ({
            documentId: item.documentId,
            prato: {
                documentId: item.prato?.documentId,
                nome: item.prato?.nome,
                preco: item.prato?.preco,
                rating: item.prato?.rating,
                imagem: item.prato?.imagem?.url
                    ? `${STRAPI_URL}${item.prato.imagem.url}`
                    : null,
            },
            quantidade: item.quantidade,
            estado: item.estado,
            subtotal: item.subtotal,
        })) || [],
        estado: pedido.estado,
        total: pedido.total,
        submetido: pedido.submetido,
        valorEntrega: pedido.valorEntrega,
        desconto: pedido.desconto,
    };
}

// Atualizar estado de item do pedido
export async function atualizarEstadoItem(
    itemId: string,
    estado: 'pendente' | 'em preparação' | 'pronto' | 'entregue' | 'em falta'
) {
    try {
        const data = await fetchStrapi(`/item-pedidos/${itemId}`, {
            method: 'PUT',
            body: JSON.stringify({
                data: { estado }
            }),
        });
        return data.data;
    } catch (error) {
        console.error('Erro ao atualizar estado do item:', error);
        throw error;
    }
}

export async function buscarProdutosPorRestaurante(restauranteId: string) {
    try {
        const data = await fetchStrapi(`/pratos?filters[restaurante][id][$eq]=${restauranteId}&populate=*`);
        return data.data;
    } catch (error) {
        console.error('Erro ao buscar produtos do restaurante:', error);
        return [];
    }
}

export async function buscarProdutosPorCategoria(categoria: string) {
    try {
        const data = await fetchStrapi(`/pratos?filters[categoria][$eq]=${categoria}&populate=*`);
        return data.data;
    } catch (error) {
        console.error('Erro ao buscar produtos por categoria:', error);
        return [];
    }
}













// ============= BUSCA E FILTROS =============

export async function buscarComFiltros(contentType: string, filtros: any) {
    try {
        const queryParams = new URLSearchParams();

        Object.keys(filtros).forEach(key => {
            queryParams.append(`filters[${key}][$eq]`, filtros[key]);
        });

        queryParams.append('populate', '*');

        const data = await fetchStrapi(`/${contentType}?${queryParams.toString()}`);
        return data.data;
    } catch (error) {
        console.error('Erro ao buscar com filtros:', error);
        return [];
    }
}

// ============= UPLOAD DE IMAGENS =============

export async function uploadImagem(file: any) {
    try {
        const userToken = await getUserToken();
        const formData = new FormData();
        formData.append('files', file);

        const response = await fetch(`${STRAPI_URL}/api/upload`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${userToken}`,
            },
            body: formData,
        });

        if (!response.ok) {
            throw new Error('Erro ao fazer upload');
        }

        const data = await response.json();
        return data[0];
    } catch (error) {
        console.error('Erro ao fazer upload:', error);
        throw error;
    }
}


// ============= HELPER: Construir URL de imagem =============

export function getImageUrl(imageData: any) {
    if (!imageData) return null;

    if (imageData.url?.startsWith('http')) {
        return imageData.url;
    }

    return `${STRAPI_URL}${imageData.url}`;
}





