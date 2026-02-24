// components/DepthAccordion.tsx
import { Accordion } from 'heroui-native';
import { View, Text } from 'react-native';
import { useColors } from '../func/cores';

export default function DepthAccordion() {
  const cores = useColors();

  return (
    <Accordion 
      selectionMode="single" 
      variant="surface"
      className="gap-3" // Espaçamento entre items
    >
      <Accordion.Item 
        value="1"
        className="rounded-2xl overflow-hidden"
        style={{
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 5, // Para Android
        }}
      >
        <Accordion.Trigger className="px-6 py-4">
          <View className="flex-row items-center flex-1 gap-3">
            <Text className="text-foreground text-base font-semibold flex-1">
              Item com Profundidade
            </Text>
          </View>
          <Accordion.Indicator />
        </Accordion.Trigger>

        <Accordion.Content className="px-6 pb-4">
          <Text className="text-muted leading-relaxed">
            Conteúdo com animação suave de entrada
          </Text>
        </Accordion.Content>
      </Accordion.Item>
    </Accordion>
  );
}
