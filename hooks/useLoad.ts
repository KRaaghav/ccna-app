import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/**
 * Runs an async loader every time the screen comes into focus, so numbers are
 * always fresh after you finish a quiz and come back.
 */
export function useFocusLoad<T>(loader: () => Promise<T>, deps: unknown[] = []): { data: T | null; reload: () => void } {
  const [data, setData] = useState<T | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(() => {
    let alive = true;
    loader()
      .then((d) => alive && setData(d))
      .catch((e) => console.warn('load failed', e));
    return () => {
      alive = false;
    };
  }, deps);
  useFocusEffect(run);
  return { data, reload: run };
}
