// Alert.alert works on iOS and Android but does nothing in a browser. On the
// web this hands the message to the DialogHost component, which draws it.

import { Alert, AlertButton, Platform } from 'react-native';

export interface Dialog {
  title: string;
  message?: string;
  buttons: AlertButton[];
}

let host: ((d: Dialog) => void) | null = null;
/** DialogHost registers itself here. Returns a function that unregisters it. */
export function onDialog(show: (d: Dialog) => void): () => void {
  host = show;
  return () => {
    if (host === show) host = null;
  };
}

export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== 'web') Alert.alert(title, message, buttons);
  else host?.({ title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] });
}
