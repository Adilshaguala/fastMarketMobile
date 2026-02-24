// components/IPInput.tsx
import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { View } from 'react-native';
import { TextField } from 'heroui-native';
import { AppText } from '@/src/components/app-text';
import { useColors } from '@/src/func/cores';
import * as Haptics from 'expo-haptics';

interface IPInputProps {
  defaultValue?: string;
  onIPChange?: (ip: string, isValid: boolean) => void;
  label?: string;
  description?: string;
  isRequired?: boolean;
}

export interface IPInputRef {
  /** Verifica se o IP é válido */
  isValid: () => boolean;
  /** Retorna o IP completo */
  getValue: () => string;
  /** Força validação e mostra erros */
  validate: () => boolean;
  /** Limpa o campo */
  clear: () => void;
  /** Define novo valor */
  setValue: (ip: string) => void;
}

const IPInput = forwardRef<IPInputRef, IPInputProps>(
  (
    {
      defaultValue = '192.168.0.0',
      onIPChange,
      label = 'Endereço IP',
      description = 'Digite um endereço IP válido',
      isRequired = false,
    },
    ref
  ) => {
    const cores = useColors();

    // Parse do valor inicial
    const parseIP = (ip: string): string[] => {
      const parts = ip.split('.');
      return [
        parts[0] || '192',
        parts[1] || '168',
        parts[2] || '0',
        parts[3] || '0',
      ];
    };

    // Estados dos 4 octetos
    const [octeto1, setOcteto1] = useState(parseIP(defaultValue)[0]);
    const [octeto2, setOcteto2] = useState(parseIP(defaultValue)[1]);
    const [octeto3, setOcteto3] = useState(parseIP(defaultValue)[2]);
    const [octeto4, setOcteto4] = useState(parseIP(defaultValue)[3]);

    // Estados de erro
    const [error, setError] = useState('');
    const [touched, setTouched] = useState(false);

    // Validar octeto (0-255)
    const validateOcteto = (value: string): boolean => {
      if (value === '') return false;
      const num = parseInt(value, 10);
      return !isNaN(num) && num >= 0 && num <= 255;
    };

    // Validar IP completo - RETORNA BOOLEAN
    const isValidIP = (): boolean => {
      // Verifica se todos estáo preenchidos
      if (!octeto1 || !octeto2 || !octeto3 || !octeto4) {
        return false;
      }

      // Converte para números
      const nums = [
        parseInt(octeto1, 10),
        parseInt(octeto2, 10),
        parseInt(octeto3, 10),
        parseInt(octeto4, 10),
      ];

      // Verifica se todos sóo válidos (0-255)
      return !nums.some((num) => isNaN(num) || num < 0 || num > 255);
    };

    // Validar e setar mensagem de erro
    const validateWithError = (): boolean => {
      // Verifica se todos estáo preenchidos
      if (!octeto1 || !octeto2 || !octeto3 || !octeto4) {
        setError('Todos os campos sóo obrigatórios');
        return false;
      }

      // Converte para números
      const nums = [
        parseInt(octeto1, 10),
        parseInt(octeto2, 10),
        parseInt(octeto3, 10),
        parseInt(octeto4, 10),
      ];

      // Verifica se todos sóo válidos
      if (nums.some((num) => isNaN(num) || num < 0 || num > 255)) {
        setError('Valores devem estar entre 0 e 255');
        return false;
      }

      setError('');
      return true;
    };

    // Obter IP completo
    const getFullIP = (): string => {
      return `${octeto1}.${octeto2}.${octeto3}.${octeto4}`;
    };

    // Expor métodos via ref
    useImperativeHandle(ref, () => ({
      isValid: isValidIP,
      getValue: getFullIP,
      validate: () => {
        setTouched(true);
        return validateWithError();
      },
      clear: () => {
        setOcteto1('192');
        setOcteto2('168');
        setOcteto3('0');
        setOcteto4('0');
        setError('');
        setTouched(false);
      },
      setValue: (ip: string) => {
        const parts = parseIP(ip);
        setOcteto1(parts[0]);
        setOcteto2(parts[1]);
        setOcteto3(parts[2]);
        setOcteto4(parts[3]);
      },
    }));

    // Validar em tempo real
    useEffect(() => {
      if (touched) {
        validateWithError();
      }

      // Callback com IP e validação
      if (onIPChange) {
        const fullIP = getFullIP();
        const valid = isValidIP();
        onIPChange(fullIP, valid);
      }
    }, [octeto1, octeto2, octeto3, octeto4]);

    // Handler para mudança com validação
    const handleOctetoChange = (
      value: string,
      setter: (val: string) => void
    ) => {
      // Remove não-numéricos
      const numericValue = value.replace(/[^0-9]/g, '');

      // Limita a 3 dígitos
      const limitedValue = numericValue.slice(0, 3);

      // Valida range (0-255)
      if (limitedValue === '') {
        setter('');
        return;
      }

      const num = parseInt(limitedValue, 10);
      if (num >= 0 && num <= 255) {
        setter(limitedValue);
      }
    };

    return (
      <TextField isRequired={isRequired} isInvalid={touched && error.length > 0}>
        <TextField.Label>{label}</TextField.Label>

        <View className="flex-row items-center gap-2">
          {/* Octeto 1 */}
          <View className="flex-1">
            <TextField.Input
              value={octeto1}
              onChangeText={(value) => handleOctetoChange(value, setOcteto1)}
              onFocus={() => setTouched(true)}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="192"
              className="text-center font-mono text-lg"
              style={{ textAlign: 'center' }}
            />
          </View>

          <AppText className="text-foreground text-xl font-bold">.</AppText>

          {/* Octeto 2 */}
          <View className="flex-1">
            <TextField.Input
              value={octeto2}
              onChangeText={(value) => handleOctetoChange(value, setOcteto2)}
              onFocus={() => setTouched(true)}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="168"
              className="text-center font-mono text-lg"
              style={{ textAlign: 'center' }}
            />
          </View>

          <AppText className="text-foreground text-xl font-bold">.</AppText>

          {/* Octeto 3 */}
          <View className="flex-1">
            <TextField.Input
              value={octeto3}
              onChangeText={(value) => handleOctetoChange(value, setOcteto3)}
              onFocus={() => setTouched(true)}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="0"
              className="text-center font-mono text-lg"
              style={{ textAlign: 'center' }}
            />
          </View>

          <AppText className="text-foreground text-xl font-bold">.</AppText>

          {/* Octeto 4 */}
          <View className="flex-1">
            <TextField.Input
              value={octeto4}
              onChangeText={(value) => handleOctetoChange(value, setOcteto4)}
              onFocus={() => setTouched(true)}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="0"
              className="text-center font-mono text-lg"
              style={{ textAlign: 'center' }}
            />
          </View>
        </View>

        {touched && error ? (
          <TextField.ErrorMessage>{error}</TextField.ErrorMessage>
        ) : (
          <TextField.Description>{description}</TextField.Description>
        )}

        {/* Preview do IP com indicador de validade */}
        <View className="mt-2 bg-surface rounded-lg p-3 flex-row items-center justify-between">
          <View className="flex-1">
            <AppText className="text-muted text-xs mb-1">IP Completo:</AppText>
            <AppText className="text-foreground font-mono text-base">
              {octeto1 || '___'}.{octeto2 || '___'}.{octeto3 || '___'}.
              {octeto4 || '___'}
            </AppText>
          </View>

          {/* Indicador de validade */}
          <View
            className={`px-3 py-1 rounded-full ${
              isValidIP() ? 'bg-success/20' : 'bg-danger/20'
            }`}
          >
            <AppText
              className={`text-xs font-semibold ${
                isValidIP() ? 'text-success' : 'text-danger'
              }`}
            >
              {isValidIP() ? '✓ Válido' : '✗ Inválido'}
            </AppText>
          </View>
        </View>
      </TextField>
    );
  }
);

IPInput.displayName = 'IPInput';

export default IPInput;
