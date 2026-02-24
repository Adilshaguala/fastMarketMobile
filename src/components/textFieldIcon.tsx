// src/components/IconTextField.tsx
import { ReactNode } from 'react';
import { View, Pressable } from 'react-native';
import { TextField } from 'heroui-native';
import { LucideIcon } from 'lucide-react-native';
import { useColors } from '@/src/func/cores';

interface IconTextFieldProps {
  label: string;
  placeholder: string;
  icon: LucideIcon;
  rightIcon?: ReactNode;
  value?: string;
  onChangeText?: (text: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'numeric';
  textContentType?: 'emailAddress' | 'password' | 'telephoneNumber' | 'name' | 'none';
  description?: string;
  isRequired?: boolean;
  onRightIconPress?: () => void;
}

export function IconTextField({
  label,
  placeholder,
  icon: Icon,
  rightIcon,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = 'default',
  textContentType,
  description,
  isRequired = false,
  onRightIconPress,
}: IconTextFieldProps) {
  const cores = useColors();

  return (
    <TextField isRequired={isRequired}>
      <TextField.Label>{label}</TextField.Label>
      <View className="w-full flex-row items-center">
        <Icon
          size={22}
          color={cores.foreground}
          style={{
            position: 'absolute',
            left: 10,
            zIndex: 10,
          }}
        />
        <TextField.Input
          placeholder={placeholder}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          textContentType={textContentType}
          className={`pl-10 ${rightIcon ? 'pr-12' : ''} flex-1`}
        />
        {rightIcon && (
          <Pressable
            onPress={onRightIconPress}
            style={{
              position: 'absolute',
              right: 14,
              zIndex: 10,
            }}
          >
            {rightIcon}
          </Pressable>
        )}
      </View>
      {description && (
        <TextField.Description>{description}</TextField.Description>
      )}
    </TextField>
  );
}
