import { router, useLocalSearchParams } from 'expo-router';

/** Which part of a tab is showing. It lives in the address, so other screens can link straight to a part. */
export function useView<T extends string>(views: readonly T[]): [T, (v: T) => void] {
  const { view } = useLocalSearchParams<{ view?: string }>();
  return [views.find((v) => v === view) ?? views[0], (v) => router.setParams({ view: v })];
}
