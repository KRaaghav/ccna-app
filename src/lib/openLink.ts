// Opens a website outside the app. Expo's Linking replaces the current page in
// a browser, which would throw away a quiz in progress, so the web uses a new tab.

import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { showAlert } from './alert';

export async function openLink(url: string): Promise<void> {
  try {
    if (Platform.OS === 'web') window.open(url, '_blank', 'noopener');
    else await Linking.openURL(url);
  } catch {
    showAlert('Couldn’t open the link', 'Check your connection and try again.');
  }
}
