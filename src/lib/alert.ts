// Alert.alert works on iOS and Android but does nothing in a browser, which
// left confirm dialogs (leave quiz, start exam, reset) silently stuck on web.
// This uses the browser's own confirm/alert there instead.

import { Alert, AlertButton, Platform } from 'react-native';

export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }
  const text = message ? `${title}\n\n${message}` : title;
  const cancel = buttons?.find((b) => b.style === 'cancel');
  const actions = buttons?.filter((b) => b !== cancel) ?? [];
  if (actions.length === 0) {
    globalThis.alert?.(text);
    cancel?.onPress?.();
    return;
  }
  // A browser confirm has two answers, so the first non-cancel button is "OK".
  if (globalThis.confirm?.(text)) actions[0].onPress?.();
  else cancel?.onPress?.();
}
