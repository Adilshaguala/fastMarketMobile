import { Share } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { createDeepLink } from './deeplink';

type SharePayload = {
  title?: string;
  message?: string;
  path?: string;
  imageUrl?: string | null;
};

const downloadImageToCache = async (imageUrl: string) => {
  const filename = imageUrl.split('/').pop()?.split('?')[0] ?? `share_${Date.now()}.jpg`;
  const target = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.downloadAsync(imageUrl, target);
  return target;
};

export async function shareContent({ title, message, path, imageUrl }: SharePayload) {
  const url = path ? createDeepLink(path) : undefined;
  const fullMessage = [message, url].filter(Boolean).join('\n');

  if (imageUrl) {
    try {
      const localUri = await downloadImageToCache(imageUrl);
      // Alguns apps no Android só reconhecem o link se estiver no texto.
      await Share.share({
        title,
        message: fullMessage,
        url: localUri,
      });
      return;
    } catch (error) {
      // fallback para compartilhar sem imagem
      if (await Sharing.isAvailableAsync()) {
        const localUri = await downloadImageToCache(imageUrl);
        await Sharing.shareAsync(localUri, {
          dialogTitle: title,
          mimeType: 'image/jpeg',
          UTI: 'public.jpeg',
        });
        return;
      }
    }
  }

  if (url || message) {
    await Share.share({
      title,
      message: fullMessage,
    });
    return;
  }

  if (imageUrl && (await Sharing.isAvailableAsync())) {
    const localUri = await downloadImageToCache(imageUrl);
    await Sharing.shareAsync(localUri, {
      dialogTitle: title,
    });
  }
}

export async function sharePrato(params: {
  documentId: string;
  nome?: string;
  imagemUrl?: string | null;
}) {
  return shareContent({
    title: params.nome ?? 'Prato',
    message: params.nome ? `Veja ${params.nome} no FastMarket` : 'Veja este prato no FastMarket',
    path: `/pratoDetalhes/${params.documentId}`,
    imageUrl: params.imagemUrl ?? null,
  });
}

export async function shareRestaurante(params: {
  documentId: string;
  nome?: string;
  imagemUrl?: string | null;
}) {
  return shareContent({
    title: params.nome ?? 'Restaurante',
    message: params.nome ? `Conheca ${params.nome} no FastMarket` : 'Conheca este restaurante no FastMarket',
    path: `/detalhesRestaurante/${params.documentId}`,
    imageUrl: params.imagemUrl ?? null,
  });
}
