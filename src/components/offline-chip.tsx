import { View } from 'react-native';
import { useThemeColor } from 'heroui-native';
import { Wifi, WifiOff } from 'lucide-react-native';
import { AppText } from './app-text';

type OfflineChipProps = {
  status?: 'offline' | 'online';
  label?: string;
};

export default function OfflineChip({ status = 'offline', label }: OfflineChipProps) {
  const danger = useThemeColor('danger');
  const success = useThemeColor('success');
  const foreground = useThemeColor('foreground');
  const isOnline = status === 'online';
  const accent = isOnline ? success : danger;
  const text = label ?? (isOnline ? 'Online' : 'Offline');
  const Icon = isOnline ? Wifi : WifiOff;

  return (
    <View
      className="flex-row items-center gap-1 px-3 py-1 rounded-full"
      style={{ backgroundColor: `${accent}22` }}
    >
      <Icon size={14} color={accent} />
      <AppText className="text-xs font-semibold" style={{ color: foreground }}>
        {text}
      </AppText>
    </View>
  );
}
