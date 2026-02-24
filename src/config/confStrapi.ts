import { BannersProps, Cardapio, CardRestauranteProps, ComidaProps, PedidoProps, RestauranteProps } from "@/src/components/Props";
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { DEFAULT_SETTINGS, migrateAppSettings, type AppSettings } from "@/src/settings/appSettings";
import { emitAuthRejection } from './auth-rejection-events';
//import qs from "qs";
// Chave de storage compartilhada com useAppSettings.
const SETTINGS_STORAGE_KEY = '@app_settings';

// Cache local da base URL (evita depender de AsyncStorage a cada uso síncrono).
let STRAPI_URL = DEFAULT_SETTINGS.serverOnlineUrl;
const RESTAURANTE_CACHE_PREFIX = '@cache_restaurante_';
const PRATO_CACHE_PREFIX = '@cache_prato_';

const getCachedItem = async <T>(key: string): Promise<T | null> => {
    try {
        const raw = await AsyncStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : null;
    } catch {
        return null;
    }
};

const setCachedItem = async (key: string, value: any) => {
    try {
        await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch {
        // cache é opcional
    }
};

export const getCachedRestaurante = async (documentId?: string) => {
    if (!documentId) return null;
    const safeId = encodeURIComponent(String(documentId));
    return getCachedItem<RestauranteProps>(`${RESTAURANTE_CACHE_PREFIX}${safeId}`);
};

export const getCachedPrato = async (documentId?: string) => {
    if (!documentId) return null;
    const safeId = encodeURIComponent(String(documentId));
    return getCachedItem<ComidaProps>(`${PRATO_CACHE_PREFIX}${safeId}`);
};

// Remove barras finais para evitar duplicação de "//".
const normalizeBaseUrl = (url: string) => url.replace(/\/+$/, '');

// Monta a base do Strapi de acordo com as configurações salvas.
const buildStrapiBaseUrl = (settings: AppSettings) => {
    if (settings.serverMode === 'online') {
        return normalizeBaseUrl(settings.serverOnlineUrl || DEFAULT_SETTINGS.serverOnlineUrl);
    }

    const ip = settings.serverLocalIp || DEFAULT_SETTINGS.serverLocalIp;
    const port = settings.serverLocalPort ?? DEFAULT_SETTINGS.serverLocalPort;
    return normalizeBaseUrl(`http://${ip}:${port}`);
};

// Carrega settings do storage (merge com defaults).
const getAppSettings = async (): Promise<AppSettings> => {
    try {
        const saved = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
        if (saved) {
            return migrateAppSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) });
        }
    } catch (error) {
        console.warn('Falha ao ler settings, usando defaults.', error);
    }
    return migrateAppSettings(DEFAULT_SETTINGS);
};

// Atualiza o cache STRAPI_URL com base nas configurações atuais.
const syncStrapiUrl = async () => {
    const settings = await getAppSettings();
    STRAPI_URL = buildStrapiBaseUrl(settings);
    return STRAPI_URL;
};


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
    const baseUrl = await syncStrapiUrl();
    const url = `${baseUrl}/api${endpoint}`;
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

        const contentType = response.headers.get('content-type') ?? '';
        const rawBody = await response.text();

        if (!response.ok) {
            let details = '';
            let serverMessage = '';
            if (rawBody) {
                if (contentType.includes('application/json')) {
                    try {
                        const errorBody = JSON.parse(rawBody);
                        serverMessage =
                            typeof errorBody?.error?.message === 'string'
                                ? errorBody.error.message
                                : '';
                        details = serverMessage
                            ? ` - ${serverMessage}`
                            : ` - ${JSON.stringify(errorBody)}`;
                    } catch {
                        details = ` - ${rawBody}`;
                    }
                } else {
                    details = ` - ${rawBody}`;
                }
            }

            if (response.status === 401 || response.status === 403) {
                emitAuthRejection({
                    status: response.status,
                    endpoint,
                    message: serverMessage || undefined,
                });
            }

            throw new Error(`Erro HTTP: ${response.status}${details}`);
        }

        if (!rawBody) {
            return null;
        }

        if (contentType.includes('application/json')) {
            try {
                return JSON.parse(rawBody);
            } catch {
                return null;
            }
        }

        return rawBody;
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
        const baseUrl = await syncStrapiUrl();
        const response = await fetch(`${baseUrl}/health`, {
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
        const baseUrl = await syncStrapiUrl();
        const response = await fetch(`${baseUrl}/api/auth/local`, {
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
        const baseUrl = await syncStrapiUrl();
        const response = await fetchWithTimeout(
            `${baseUrl}/api/auth/local`,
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
        const baseUrl = await syncStrapiUrl();
        const response = await fetch(`${baseUrl}/api/auth/local/register`, {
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

type LikeEntityKind = 'prato' | 'restaurante';

type ToggleLikeOptions = {
    shouldLike?: boolean;
};

export type ToggleLikeResult = {
    liked: boolean;
    likes: any[];
};

const normalizeRelationItems = (value: any): any[] => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.data)) return value.data;
    return [];
};

const resolveLikeArray = (primary: any, secondary?: any): any[] => {
    const fromPrimary = normalizeRelationItems(primary);
    if (fromPrimary.length > 0) return fromPrimary;
    return normalizeRelationItems(secondary);
};

const uniqueValues = (values: Array<string | number>) => {
    const uniqueMap = new Map<string, string | number>();
    values.forEach((value) => {
        const key = String(value);
        if (!uniqueMap.has(key)) {
            uniqueMap.set(key, value);
        }
    });
    return Array.from(uniqueMap.values());
};

const buildLikeConfig = (kind: LikeEntityKind) => {
    if (kind === 'prato') {
        return {
            targetCollection: 'pratos',
            targetField: 'users_like',
            targetFallbackField: 'user_likes',
            userField: 'prato_likes',
        };
    }

    return {
        targetCollection: 'restaurantes',
        targetField: 'user_likes',
        targetFallbackField: 'users_like',
        userField: 'restaurante_likes',
    };
};

const safeString = (value: any): string | null => {
    if (value === null || value === undefined) return null;
    return String(value);
};

export const isLikedByUser = (
    likes: any[] | undefined,
    user?: { id?: string | number | null; documentId?: string | null } | null
) => {
    if (!user || !Array.isArray(likes) || likes.length === 0) return false;

    const userId = safeString(user.id);
    const userDocumentId = safeString(user.documentId);

    return likes.some((like: any) => {
        const likeId = safeString(like?.id);
        const likeDocumentId = safeString(like?.documentId);
        return (
            (userId && likeId === userId) ||
            (userDocumentId && likeDocumentId === userDocumentId)
        );
    });
};

const putWithPayloadFallback = async (endpoint: string, payloads: any[]) => {
    let lastError: any = null;

    for (const payload of payloads) {
        try {
            await fetchStrapi(endpoint, {
                method: 'PUT',
                body: JSON.stringify(payload),
            });
            return;
        } catch (error) {
            lastError = error;
        }
    }

    throw lastError ?? new Error('Falha ao atualizar relacao de likes.');
};

const getTargetEntryByDocumentId = async (kind: LikeEntityKind, documentId: string) => {
    const config = buildLikeConfig(kind);
    const safeDocumentId = encodeURIComponent(String(documentId));
    const endpoints = [
        `/${config.targetCollection}?filters[documentId][$eq]=${safeDocumentId}&fields=id,documentId&populate[${config.targetField}][fields]=id,documentId`,
        `/${config.targetCollection}?filters[documentId][$eq]=${safeDocumentId}&fields=id,documentId&populate[${config.targetFallbackField}][fields]=id,documentId`,
        `/${config.targetCollection}?filters[documentId][$eq]=${safeDocumentId}&fields=id,documentId`,
    ];

    let lastError: any = null;
    for (const endpoint of endpoints) {
        try {
            const data = await fetchStrapi(endpoint);
            const item = Array.isArray(data?.data) ? data.data[0] : data?.data;
            return item ?? null;
        } catch (error) {
            lastError = error;
        }
    }

    throw lastError ?? new Error('Falha ao obter alvo para likes.');
};

const updateLikeFromTargetSide = async (
    kind: LikeEntityKind,
    targetDocumentId: string,
    userIdentity: { id?: string | number | null; documentId?: string | null },
    shouldLike: boolean
) => {
    const config = buildLikeConfig(kind);
    const target = await getTargetEntryByDocumentId(kind, targetDocumentId);
    const endpointIds = uniqueValues(
        [targetDocumentId, target?.id]
            .filter((value) => value !== null && value !== undefined) as Array<string | number>
    );
    const userRelationIds = uniqueValues(
        [userIdentity.id, userIdentity.documentId]
            .filter((value) => value !== null && value !== undefined) as Array<string | number>
    );

    let lastError: any = null;

    for (const endpointId of endpointIds) {
        for (const userRelationId of userRelationIds) {
            const relationPayload = shouldLike
                ? { connect: [userRelationId] }
                : { disconnect: [userRelationId] };

            const payloads = [
                { data: { [config.targetField]: relationPayload } },
                { [config.targetField]: relationPayload },
            ];

            try {
                await putWithPayloadFallback(`/${config.targetCollection}/${encodeURIComponent(endpointId)}`, payloads);
                return true;
            } catch (error) {
                lastError = error;
            }
        }
    }

    if (lastError) {
        throw lastError;
    }

    throw new Error('Não foi possível atualizar o like pelo lado do conteúdo.');
};

const updateLikeFromUserSide = async (
    kind: LikeEntityKind,
    targetDocumentId: string,
    userIdentity: { id?: string | number | null; documentId?: string | null },
    shouldLike: boolean
) => {
    const config = buildLikeConfig(kind);
    const userId = safeString(userIdentity.id);
    if (!userId) {
        throw new Error('Usuário autenticado sem ID válido para atualizar likes.');
    }

    const target = await getTargetEntryByDocumentId(kind, targetDocumentId);
    const relationCandidates = uniqueValues(
        [target?.id, targetDocumentId]
            .filter((value) => value !== null && value !== undefined) as Array<string | number>
    );

    let userData: any = null;
    try {
        userData = await fetchStrapi(`/users/${encodeURIComponent(userId)}?populate[${config.userField}][fields]=id,documentId`);
    } catch {
        userData = null;
    }

    const currentRelations = normalizeRelationItems(userData?.[config.userField]);
    const currentIds = uniqueValues(
        currentRelations
            .map((entry: any) => entry?.documentId ?? entry?.id)
            .filter((value: any) => value !== null && value !== undefined)
    );

    const preferredRelationId = relationCandidates[0];
    const nextIds = shouldLike
        ? uniqueValues([...(currentIds ?? []), ...(preferredRelationId ? [preferredRelationId] : [])])
        : currentIds.filter((id) =>
            !relationCandidates.some((candidate) => String(candidate) === String(id))
        );

    const relationPayloads = relationCandidates.flatMap((relationId) => {
        const relationChange = shouldLike
            ? { connect: [relationId] }
            : { disconnect: [relationId] };
        return [
            { [config.userField]: relationChange },
            { data: { [config.userField]: relationChange } },
        ];
    });

    const payloads = [
        ...relationPayloads,
        { [config.userField]: nextIds },
        { data: { [config.userField]: nextIds } },
    ];

    await putWithPayloadFallback(`/users/${encodeURIComponent(userId)}`, payloads);
    return true;
};

const toggleEntityLike = async (
    kind: LikeEntityKind,
    documentId: string,
    options?: ToggleLikeOptions
): Promise<ToggleLikeResult> => {
    const user = await getUserData();
    if (!user?.id && !user?.documentId) {
        throw new Error('Precisa estar autenticado para curtir.');
    }

    const target = await getTargetEntryByDocumentId(kind, documentId);
    const config = buildLikeConfig(kind);
    const currentLikes = resolveLikeArray(target?.[config.targetField], target?.[config.targetFallbackField]);
    const currentlyLiked = isLikedByUser(currentLikes, user);
    const shouldLike = options?.shouldLike ?? !currentlyLiked;

    let userSideError: any = null;
    try {
        await updateLikeFromUserSide(kind, documentId, user, shouldLike);
    } catch (error) {
        userSideError = error;
    }

    if (userSideError) {
        try {
            await updateLikeFromTargetSide(kind, documentId, user, shouldLike);
        } catch (targetError: any) {
            throw targetError ?? userSideError;
        }
    }

    try {
        const refreshed = await getTargetEntryByDocumentId(kind, documentId);
        const refreshedLikes = resolveLikeArray(
            refreshed?.[config.targetField],
            refreshed?.[config.targetFallbackField]
        );
        return {
            liked: shouldLike,
            likes: refreshedLikes,
        };
    } catch {
        const optimisticLikes = shouldLike
            ? [...currentLikes, { id: user?.id, documentId: user?.documentId }]
            : currentLikes.filter((like: any) => !isLikedByUser([like], user));

        return {
            liked: shouldLike,
            likes: optimisticLikes,
        };
    }
};

export async function alternarLikePrato(documentId: string, options?: ToggleLikeOptions) {
    return toggleEntityLike('prato', documentId, options);
}

export async function alternarLikeRestaurante(documentId: string, options?: ToggleLikeOptions) {
    return toggleEntityLike('restaurante', documentId, options);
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
        const data = await fetchStrapi(`/restaurantes?fields=documentId,nome,slogan,localizacao,rating&populate[logotipo][fields]=url&populate[user_likes][fields]=id,documentId`)
        const restaurantes: CardRestauranteProps[] = data.data.map((item: any) => {
            const likes = resolveLikeArray(item.user_likes, item.users_like);
            return {
                documentId: item.documentId,
                nome: item.nome,
                slogan: item.slogan,
                localizacao: item.localizacao,
                rating: item.rating,
                logotipo: item.logotipo?.url ? `${STRAPI_URL}${item.logotipo.url}` : null,
                user_likes: likes,
                users_like: likes,
            }
        })
        return restaurantes

    } catch (error) {
        return []
    }
}



export async function buscaCardRestaurantesPaginado({ pageSize, page }: pagination): Promise<CardRestauranteProps[] | null> {
    const endpoints = [
        `/restaurantes?fields=documentId,nome,slogan,localizacao,rating&populate[logotipo][fields]=url&populate[user_likes][fields]=id,documentId&pagination[page]=${page}&pagination[pageSize]=${pageSize}`,
        // Fallback mais permissivo.
        `/restaurantes?pagination[page]=${page}&pagination[pageSize]=${pageSize}&populate[logotipo][fields]=url&populate[user_likes][fields]=id,documentId`,
        // Fallback legado.
        `/restaurantes?pagination[page]=${page}&pagination[pageSize]=${pageSize}&populate[logotipo][fields]=url`,
    ];

    for (const endpoint of endpoints) {
        try {
            const data = await fetchStrapi(endpoint);
            const restaurantes: CardRestauranteProps[] = (data?.data ?? []).map((item: any) => {
                const likes = resolveLikeArray(item.user_likes, item.users_like);
                return {
                    documentId: item.documentId,
                    nome: item.nome,
                    slogan: item.slogan,
                    localizacao: item.localizacao,
                    rating: item.rating,
                    logotipo: item.logotipo?.url ? `${STRAPI_URL}${item.logotipo.url}` : null,
                    user_likes: likes,
                    users_like: likes,
                }
            });
            return restaurantes;
        } catch (error) {
            if (__DEV__) {
                console.warn('Falha ao buscar restaurantes com endpoint:', endpoint, error);
            }
        }
    }

    return [];
}

export async function buscarRestaurantePorId(id: string): Promise<RestauranteProps | null> {
    if (!id) {
        return null;
    }
    const safeId = encodeURIComponent(String(id));
    const cacheKey = `${RESTAURANTE_CACHE_PREFIX}${safeId}`;
    try {
        const endpoints = [
            `/restaurantes?filters[documentId][$eq]=${safeId}&populate[logotipo][fields]=url&populate[fundo][fields]=url&populate[user_likes][fields]=id,documentId`,
            `/restaurantes?filters[documentId][$eq]=${safeId}&populate[logotipo][fields]=url&populate[fundo][fields]=url`,
        ];
        let dados: any = null;
        let endpointUsado = '';
        let lastError: any = null;

        for (const endpoint of endpoints) {
            try {
                endpointUsado = endpoint;
                dados = await fetchStrapi(endpoint);
                break;
            } catch (error) {
                lastError = error;
            }
        }

        if (!dados) {
            throw lastError ?? new Error('Falha ao buscar restaurante por ID.');
        }

        if (__DEV__) {
            console.log('buscarRestaurantePorId ->', endpointUsado);
        }
        const dataItem = Array.isArray(dados.data) ? dados.data[0] : dados.data;
        if (!dataItem) return null;
        const likes = resolveLikeArray(dataItem.user_likes, dataItem.users_like);

        const restaurante: RestauranteProps = {
            documentId: dataItem.documentId,
            nome: dataItem.nome,
            slogan: dataItem.slogan,
            localizacao: dataItem.localizacao,
            rating: dataItem.rating,
            logo: dataItem.logotipo?.url
                ? { uri: `${STRAPI_URL}${dataItem.logotipo.url}` }
                : null,
            imagem: dataItem.fundo?.url
                ? { uri: `${STRAPI_URL}${dataItem.fundo.url}` }
                : null,
            telefone: dataItem.telefone,
            email: dataItem.email,
            latitude: dataItem.latitude,
            longitude: dataItem.longitude,
            user_likes: likes,
            users_like: likes,
        }
        await setCachedItem(cacheKey, restaurante);
        return restaurante

    } catch (error) {
        console.log(error)
        const cached = await getCachedItem<RestauranteProps>(cacheKey);
        if (cached) return cached;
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
    if (!id) {
        return null;
    }
    const safeId = encodeURIComponent(String(id));
    const cacheKey = `${PRATO_CACHE_PREFIX}${safeId}`;
    try {
        const endpoints = [
            `/pratos?filters[documentId][$eq]=${safeId}&populate[imagem][fields]=url&populate[users_like][fields]=id,documentId&populate[categorias][populate][pratos][populate][imagem][fields]=url&populate[restaurante][fields]=documentId,nome,slogan,localizacao,rating&populate[restaurante][populate][logotipo][fields]=url,name,alternativeText`,
            `/pratos?filters[documentId][$eq]=${safeId}&populate[imagem][fields]=url&populate[categorias][populate][pratos][populate][imagem][fields]=url&populate[restaurante][fields]=documentId,nome,slogan,localizacao,rating&populate[restaurante][populate][logotipo][fields]=url,name,alternativeText`,
        ];
        let data: any = null;
        let endpointUsado = '';
        let lastError: any = null;

        for (const endpoint of endpoints) {
            try {
                endpointUsado = endpoint;
                data = await fetchStrapi(endpoint);
                break;
            } catch (error) {
                lastError = error;
            }
        }

        if (!data) {
            throw lastError ?? new Error('Falha ao buscar prato por ID.');
        }

        if (__DEV__) {
            console.log('buscarProdutoPorId ->', endpointUsado);
        }

        if (!data?.data) return null;

        const item = Array.isArray(data.data) ? data.data[0] : data.data;
        if (!item) return null;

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
            user_likes: resolveLikeArray(item.users_like, item.user_likes),
            users_like: resolveLikeArray(item.users_like, item.user_likes),
        };

        await setCachedItem(cacheKey, produto);
        return produto;

    } catch (error) {
        console.error("Erro ao buscar produto por ID:", error);
        const cached = await getCachedItem<ComidaProps>(cacheKey);
        if (cached) return cached;
        return null;
    }
}
interface pagination {
    pageSize?: number
    page?: number
}


export async function buscarProdutosParaCardPaginado({ pageSize, page }: pagination) {
    const endpoints = [
        `/pratos?fields=documentId,nome,preco,rating,tempoEntrega&populate[imagem][fields]=url&populate[users_like][fields]=id,documentId&populate[restaurante][fields]=documentId&populate[categorias][fields]=nome,documentId&pagination[page]=${page}&pagination[pageSize]=${pageSize}`,
        `/pratos?fields=documentId,nome,preco,rating,tempoEntrega&populate[imagem][fields]=url&populate[users_like][fields]=id,documentId&populate[restaurante][fields]=documentId&pagination[page]=${page}&pagination[pageSize]=${pageSize}`,
        // Fallback legado.
        `/pratos?fields=documentId,nome,preco,rating,tempoEntrega&populate[imagem][fields]=url&populate[restaurante][fields]=documentId&pagination[page]=${page}&pagination[pageSize]=${pageSize}`,
    ];

    for (const endpoint of endpoints) {
        try {
            const data = await fetchStrapi(endpoint);

            const produtos = (data?.data ?? []).map((item: any) => {
                const likes = resolveLikeArray(item.users_like, item.user_likes);
                return {
                    documentId: item.documentId,
                    restauranteId: item.restaurante?.documentId,
                    nome: item.nome,
                    preco: item.preco,
                    rating: item.rating,
                    tempoEntrega: item.tempoEntrega,
                    imagem: item.imagem?.url
                        ? `${STRAPI_URL}${item.imagem.url}`
                        : null,
                    categorias: item.categorias?.map((cat: any) => ({
                        documentId: cat.documentId,
                        nome: cat.nome,
                    })) ?? [],
                    user_likes: likes,
                    users_like: likes,
                };
            });

            return produtos;
        } catch (error) {
            if (__DEV__) {
                console.warn('Falha ao buscar pratos com endpoint:', endpoint, error);
            }
        }
    }

    return [];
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
                    selecionado: true,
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
                    selecionado: true,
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

// Atualizar seleção de item
export async function atualizarSelecionadoItem(itemId: string, selecionado: boolean) {
    try {
        const data = await fetchStrapi(`/item-pedidos/${itemId}`, {
            method: 'PUT',
            body: JSON.stringify({
                data: { selecionado }
            }),
        });
        return data.data;
    } catch (error) {
        console.error('Erro ao atualizar seleção do item:', error);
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

export async function apagarHistoricoPedidos(userId: string): Promise<{ total: number; removidos: number; falhas: number }> {
    const historico = await buscarHistoricoPedidos(userId);
    if (historico.length === 0) {
        return { total: 0, removidos: 0, falhas: 0 };
    }

    const pedidosValidos = historico.filter(
        (pedido): pedido is PedidoProps & { documentId: string } => Boolean(pedido.documentId)
    );

    if (pedidosValidos.length === 0) {
        return { total: historico.length, removidos: 0, falhas: historico.length };
    }

    const resultados = await Promise.allSettled(
        pedidosValidos.map((pedido) => apagarPedido(pedido.documentId))
    );

    const removidos = resultados.filter((resultado) => resultado.status === 'fulfilled').length;
    const falhas = resultados.length - removidos;

    return {
        total: resultados.length,
        removidos,
        falhas,
    };
}

// Atualizar seleção do pedido
export async function atualizarSelecionadoPedido(pedidoId: string, selecionado: boolean) {
    try {
        const data = await fetchStrapi(`/pedidos/${pedidoId}`, {
            method: 'PUT',
            body: JSON.stringify({
                data: { selecionado }
            }),
        });
        return data.data;
    } catch (error) {
        console.error('Erro ao atualizar seleção do pedido:', error);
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
    estado: 'pendente' | 'em prepara\u00E7\u00E3o' | 'pronto' | 'a caminho' | 'entregue' | 'cancelado'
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
            `/pedidos?filters[user][id][$eq]=${userId}&filters[submetido][$eq]=false&populate[item_pedidos][populate][prato][fields]=documentId,nome,preco,rating,tempoEntrega&populate[item_pedidos][populate][prato][populate][imagem][fields]=url&populate[restaurante][fields]=documentId,nome,slogan,localizacao,rating,telefone&populate[restaurante][populate][logotipo][fields]=url`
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
            `/pedidos?filters[user][id][$eq]=${userId}&filters[submetido][$eq]=false&populate[item_pedidos][populate][prato][fields]=documentId,nome,preco,rating,tempoEntrega&populate[item_pedidos][populate][prato][populate][imagem][fields]=url&populate[restaurante][fields]=documentId,nome,slogan,localizacao,rating,telefone&populate[restaurante][populate][logotipo][fields]=url`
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
            `/pedidos?filters[user][id][$eq]=${userId}&filters[submetido][$eq]=true&filters[estado][$in][0]=entregue&filters[estado][$in][1]=cancelado&sort=createdAt:desc&populate[item_pedidos][populate][prato][fields]=documentId,nome,preco,rating,tempoEntrega&populate[item_pedidos][populate][prato][populate][imagem][fields]=url&populate[restaurante][fields]=documentId,nome,slogan,localizacao,rating,telefone&populate[restaurante][populate][logotipo][fields]=url`
        );

        return data.data.map(mapearPedido);
    } catch (error) {
        console.error('Erro ao buscar histórico:', error);
        return [];
    }
}

// Buscar pedidos submetidos (em andamento)
export async function buscarPedidosSubmetidosAtivos(userId: string): Promise<PedidoProps[]> {
    try {
        const estadosAtivos = ['pendente', 'em prepara\u00E7\u00E3o', 'pronto', 'a caminho']
            .map((estado) => encodeURIComponent(estado));

        const safeUserId = encodeURIComponent(String(userId));
        const data = await fetchStrapi(
            `/pedidos?filters[user][id][$eq]=${safeUserId}&filters[submetido][$eq]=true&filters[estado][$in][0]=${estadosAtivos[0]}&filters[estado][$in][1]=${estadosAtivos[1]}&filters[estado][$in][2]=${estadosAtivos[2]}&filters[estado][$in][3]=${estadosAtivos[3]}&sort=createdAt:desc&populate[item_pedidos][populate][prato][fields]=documentId,nome,preco,rating,tempoEntrega&populate[item_pedidos][populate][prato][populate][imagem][fields]=url&populate[restaurante][fields]=documentId,nome,slogan,localizacao,rating,telefone&populate[restaurante][populate][logotipo][fields]=url`
        );

        return data.data.map(mapearPedido);
    } catch (error) {
        console.error('Erro ao buscar pedidos submetidos:', error);
        return [];
    }
}
// Buscar pedido por ID
export async function buscarPedidoPorId(pedidoId: string): Promise<PedidoProps | null> {
    try {
        const data = await fetchStrapi(
            `/pedidos/${pedidoId}?populate[item_pedidos][populate][prato][fields]=documentId,nome,preco,rating,tempoEntrega&populate[item_pedidos][populate][prato][populate][imagem][fields]=url&populate[restaurante][fields]=documentId,nome,slogan,localizacao,rating,telefone&populate[restaurante][populate][logotipo][fields]=url`
        );

        if (!data.data) return null;
        return mapearPedido(data.data);
    } catch (error) {
        console.error('Erro ao buscar pedido:', error);
        return null;
    }
}

const normalizeStateValue = (estado: any) =>
    typeof estado === 'string'
        ? estado
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
        : '';

const normalizarEstadoPedido = (estado: any): PedidoProps['estado'] => {
    const value = normalizeStateValue(estado);
    switch (value) {
        case 'pendente':
            return 'pendente';
        case 'em preparacao':
            return 'em prepara\u00E7\u00E3o';
        case 'pronto':
            return 'pronto';
        case 'a caminho':
            return 'a caminho';
        case 'entregue':
            return 'entregue';
        case 'cancelado':
            return 'cancelado';
        default:
            return 'pendente';
    }
};

const normalizarEstadoItem = (estado: any) => {
    const value = normalizeStateValue(estado);
    switch (value) {
        case 'pendente':
            return 'pendente';
        case 'em preparacao':
            return 'em prepara\u00E7\u00E3o';
        case 'pronto':
            return 'pronto';
        case 'entregue':
            return 'entregue';
        case 'em falta':
            return 'em falta';
        default:
            return 'pendente';
    }
};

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
              telefone: pedido.restaurante.telefone,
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
                  tempoEntrega: item.prato?.tempoEntrega,
                  imagem: item.prato?.imagem?.url
                      ? `${STRAPI_URL}${item.prato.imagem.url}`
                      : null,
              },
              quantidade: item.quantidade,
              estado: normalizarEstadoItem(item.estado),
              subtotal: item.subtotal,
              selecionado: item.selecionado ?? true,
          })) || [],
          estado: normalizarEstadoPedido(pedido.estado),
          total: pedido.total,
          submetido: pedido.submetido,
          selecionado: pedido.selecionado ?? true,
          valorEntrega: pedido.valorEntrega,
          desconto: pedido.desconto,
          createdAt: pedido.createdAt,
          updatedAt: pedido.updatedAt,
      };
  }

// Atualizar estado de item do pedido
export async function atualizarEstadoItem(
    itemId: string,
    estado: 'pendente' | 'em prepara\u00E7\u00E3o' | 'pronto' | 'entregue' | 'em falta'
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
        const baseUrl = await syncStrapiUrl();
        const userToken = await getUserToken();
        const formData = new FormData();
        formData.append('files', file);

        const response = await fetch(`${baseUrl}/api/upload`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${userToken}`,
            },
            body: formData,
        });

        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                let serverMessage = '';
                try {
                    const errorBody = await response.json();
                    serverMessage =
                        typeof errorBody?.error?.message === 'string'
                            ? errorBody.error.message
                            : '';
                } catch {
                    serverMessage = '';
                }

                emitAuthRejection({
                    status: response.status,
                    endpoint: '/upload',
                    message: serverMessage || undefined,
                });
            }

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

    // Usa o STRAPI_URL em cache (atualizado via syncStrapiUrl).
    return `${STRAPI_URL}${imageData.url}`;
}











