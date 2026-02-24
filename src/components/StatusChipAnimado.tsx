// src/components/StatusChip.tsx (versóo animada)
import { Chip } from 'heroui-native';
import Animated, {
    FadeIn,
    FadeOut,
    Layout
} from 'react-native-reanimated';
import {
    List,
    CookingPot,
    CheckCheck,
    Truck,
    Handshake,
    X,
    Ban,
    LucideIcon
} from 'lucide-react-native';
import { useColors } from '../func/cores';

// ... (mesmo código de tipos e interface)
type OrderStatus =
    | 'pendente'
    | 'em preparação'
    | 'pronto'
    | 'a caminho'
    | 'entregue'
    | 'em falta'
    | 'cancelado';

interface StatusConfig {
    icon: LucideIcon;
    label: string;
    variant: 'soft' | 'primary' | 'tertiary';
    color?: 'danger';
    iconColor: string;
    className?: string;
    labelClassName?: string;
}

interface StatusChipProps {
    /** Estado atual do pedido */
    status: OrderStatus;
    /** Tamanho do chip */
    size?: 'sm' | 'md' | 'lg';
    /** Classe CSS adicional */
    className?: string;
}



export function StatusChip({
    status,
    size = 'sm',
    className = ''
}: StatusChipProps) {
    const cores = useColors();

    // ... (mesmo statusConfig)
    const statusConfig: Record<OrderStatus, StatusConfig> = {
        'pendente': {
            icon: List,
            label: 'Pendente',
            variant: 'soft',
            iconColor: cores.accent,
        },
        'em preparação': {
            icon: CookingPot,
            label: 'Em preparação',
            variant: 'soft',
            iconColor: cores.accent,
        },
        'pronto': {
            icon: CheckCheck,
            label: 'Pronto',
            variant: 'soft',
            iconColor: cores.accent,
        },
        'a caminho': {
            icon: Truck,
            label: 'A caminho',
            variant: 'soft',
            iconColor: cores.accent,
        },
        'entregue': {
            icon: Handshake,
            label: 'Entregue',
            variant: 'tertiary',
            iconColor: cores.success,
            className: 'bg-success/15',
            labelClassName: 'text-success',
        },
        'em falta': {
            icon: X,
            label: 'Em falta',
            variant: 'soft',
            color: 'danger',
            iconColor: cores.danger,
        },
        'cancelado': {
            icon: Ban,
            label: 'Cancelado',
            variant: 'primary',
            color: 'danger',
            iconColor: 'white',
        },
    };





    const config = statusConfig[status];
    const Icon = config.icon;

    return (
        <Animated.View
            entering={FadeIn.duration(200)}
            exiting={FadeOut.duration(200)}
            layout={Layout.springify()}
        >
            <Chip
                size={size}
                variant={config.variant}
                color={config.color}
                className={`${config.className || ''} ${className}`}
            >
                <Icon color={config.iconColor} size={18} />
                <Chip.Label className={config.labelClassName}>
                    {config.label}
                </Chip.Label>
            </Chip>
        </Animated.View>
    );
}
