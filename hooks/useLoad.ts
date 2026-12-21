import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Runs an async loader every time the screen comes into focus, so numbers are
 * always fresh after you finish a quiz and come back.
 */
export function useFocusLoad<T>(loader: () => Promise<T>): { data: T | null; reload: () => void } {
  const [data, setData] = useState<T | null>(null);
  // Keep the latest loader without re-subscribing to focus events on every render.
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });
  const run = useCallback(() => {
    let alive = true;
    loaderRef
      .current()
      .then((d) => alive && setData(d))
      .catch((e) => console.warn('load failed', e));
    return () => {
      alive = false;
    };
  }, []);
  useFocusEffect(run);
  return { data, reload: run };
}
