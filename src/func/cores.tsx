// src/hooks/useColors.ts
import { useThemeColor } from 'heroui-native';

/**
 * Hook para acessar todas as cores do tema atual do HeroUI Native
 * Retorna valores em formato hex (#RRGGBB) prontos para uso
 */
export function useColors() {
  return {
    // ==================== CORES BASE ====================
    /** Cor principal do texto */
    foreground: useThemeColor('foreground'),
    /** Cor de fundo principal */
    background: useThemeColor('background'),
    
    // ==================== SUPERFÍCIES ====================
    /** Cor de superfície (cards, accordions, não-overlay) */
    surface: useThemeColor('surface'),
    /** Cor de superfície com foreground */
    surfaceForeground: useThemeColor('surface-foreground'),
    
    /** Cor de overlay (dialogs, popovers, modals, menus) */
    overlay: useThemeColor('overlay'),
    /** Cor de overlay com foreground */
    overlayForeground: useThemeColor('overlay-foreground'),
    
    // ==================== CORES SEMÂNTICAS ====================
    /** Cor de destaque/acento principal */
    accent: useThemeColor('accent'),
    /** Cor de texto sobre accent */
    accentForeground: useThemeColor('accent-foreground'),
    
    /** Cor padrão */
    default: useThemeColor('default'),
    /** Cor de texto sobre default */
    defaultForeground: useThemeColor('default-foreground'),
    
    // ==================== CORES DE STATUS ====================
    /** Cor de sucesso (verde) */
    success: useThemeColor('success'),
    /** Cor de texto sobre success */
    successForeground: useThemeColor('success-foreground'),
    
    /** Cor de aviso (amarelo/laranja) */
    warning: useThemeColor('warning'),
    /** Cor de texto sobre warning */
    warningForeground: useThemeColor('warning-foreground'),
    
    /** Cor de perigo/erro (vermelho) */
    danger: useThemeColor('danger'),
    /** Cor de texto sobre danger */
    dangerForeground: useThemeColor('danger-foreground'),
    
    // ==================== CORES AUXILIARES ====================
    /** Cor neutra/esmaecida para textos secundários */
    muted: useThemeColor('muted'),
    
    // ==================== COMPONENTES ESPECÍFICOS ====================
    /** Cor de fundo de segmentos */
    segment: useThemeColor('segment'),
    /** Cor de texto de segmentos */
    segmentForeground: useThemeColor('segment-foreground'),
    
    // ==================== FORM FIELDS ====================
    /** Cor de texto de campos de formulário */
    fieldForeground: useThemeColor('field-foreground'),
    /** Cor de placeholder de campos */
    fieldPlaceholder: useThemeColor('field-placeholder'),
    /** Cor de borda de campos */
    fieldBorder: useThemeColor('field-border'),
    
    // ==================== DIVISORES E BORDAS ====================
    /** Cor de divisores/separadores */
    divider: useThemeColor('divider'),
    /** Cor de bordas */
    border: useThemeColor('border'),
    
    // ==================== LINKS ====================
    /** Cor de links */
    link: useThemeColor('link'),
  };
}

/**
 * Hook para acessar uma cor específica do tema
 * @param color - Nome da cor do tema
 * @returns Valor hex da cor
 * 
 * @example
 * const accentColor = useColor('accent');
 * const dangerColor = useColor('danger');
 */
export function useColor(color: string): string {
  return useThemeColor(color as any);
}

/**
 * Hook otimizado que retorna apenas as cores mais usadas
 * Use este quando não precisar de todas as cores
 */
export function useCommonColors() {
  return {
    foreground: useThemeColor('foreground'),
    background: useThemeColor('background'),
    accent: useThemeColor('accent'),
    success: useThemeColor('success'),
    warning: useThemeColor('warning'),
    danger: useThemeColor('danger'),
    muted: useThemeColor('muted'),
  };
}

/**
 * Hook que retorna apenas cores de status
 */
export function useStatusColors() {
  return {
    success: useThemeColor('success'),
    successForeground: useThemeColor('success-foreground'),
    warning: useThemeColor('warning'),
    warningForeground: useThemeColor('warning-foreground'),
    danger: useThemeColor('danger'),
    dangerForeground: useThemeColor('danger-foreground'),
  };
}

/**
 * Hook que retorna apenas cores de superfície
 */
export function useSurfaceColors() {
  return {
    surface: useThemeColor('surface'),
    surfaceForeground: useThemeColor('surface-foreground'),
    overlay: useThemeColor('overlay'),
    overlayForeground: useThemeColor('overlay-foreground'),
  };
}
