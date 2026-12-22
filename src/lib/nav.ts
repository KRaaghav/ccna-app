// "Back" that always goes somewhere: if there's no history (e.g. the page was
// reloaded on web, or opened from a notification), go Home instead.

import { router } from 'expo-router';

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
