import { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Colors, FontFamily, Radius } from '../theme/colors';
import { AppIcon } from './AppIcon';

const webPointer = Platform.OS === 'web' ? { cursor: 'pointer' } : null;

/**
 * Shared accessible form input with leading icon and eye/eye-off password visibility toggle.
 */
export function AuthInputField({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  error = '',
  leftIcon = '',
}) {
  const [focused, setFocused] = useState(false);
  const [showPw, setShowPw] = useState(false);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.container,
          focused && styles.containerFocused,
          error && styles.containerError,
        ]}
      >
        {leftIcon ? (
          <View style={styles.leadingIcon}>
            <AppIcon
              name={leftIcon}
              size={18}
              color={focused ? Colors.primary : Colors.textMuted}
            />
          </View>
        ) : null}

        <TextInput
          accessibilityLabel={label}
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={Colors.textMuted}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && !showPw}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          selectionColor={Colors.primary}
        />

        {secureTextEntry ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={showPw ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            onPress={() => setShowPw((p) => !p)}
            style={[styles.eyeBtn, webPointer]}
            activeOpacity={0.7}
          >
            <AppIcon
              name={showPw ? 'eye' : 'eye-off'}
              size={20}
              color={showPw ? Colors.primary : Colors.textSecondary}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  label: {
    fontFamily: FontFamily.bold,
    fontSize: 13,
    color: Colors.textPrimary,
    marginBottom: 6,
    includeFontPadding: false,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    paddingLeft: 12,
    paddingRight: 6,
    minHeight: 50,
  },
  containerFocused: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  containerError: {
    borderColor: Colors.danger,
  },
  leadingIcon: {
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 15,
    color: Colors.textPrimary,
    paddingVertical: 10,
    includeFontPadding: false,
  },
  eyeBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
  },
  errorText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: Colors.danger,
    marginTop: 4,
    includeFontPadding: false,
  },
});
