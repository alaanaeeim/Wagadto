import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';

/**
 * Loads data each time the screen is opened or returned to. Old data stays on
 * screen while it refreshes. `load` must be stable (module level or useCallback).
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const id = ++latest.current;
    setFailed(false);
    try {
      const next = await load();
      if (id === latest.current) {
        setData(next);
      }
    } catch (e) {
      if (id === latest.current) {
        console.warn('Loading failed', e);
        setFailed(true);
      }
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      reload();
      return () => {
        latest.current++;
      };
    }, [reload]),
  );

  return { data, setData, failed, reload };
}
