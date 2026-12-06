import { Alert, Platform } from 'react-native';

/**
 * Show a simple notification dialog across both Native and Web platforms.
 */
export function showNotice(title, message) {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.alert) {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

/**
 * Ask for user confirmation before performing an action (Web + Native safe).
 */
export function confirmAction(title, message, onConfirm, confirmLabel = 'Ya') {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.confirm) {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm?.();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: 'Batal', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
