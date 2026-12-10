import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

/** useState that survives a refresh. Change the key when the saved shape changes. */
export function usePersisted<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? (JSON.parse(saved) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage blocked or full: the game still works, it just will not survive a refresh.
    }
  }, [key, value]);
  return [value, setValue];
}

/** Seconds until `endsAt`; calls `onExpire` once it passes. Runs on the wall clock, so a refresh cannot add time. */
export function useCountdown(endsAt: number | null, onExpire: () => void): number {
  const [now, setNow] = useState(() => Date.now());
  const expire = useRef(onExpire);
  useLayoutEffect(() => {
    expire.current = onExpire;
  });
  useLayoutEffect(() => {
    if (endsAt === null) return;
    const tick = () => {
      setNow(Date.now());
      if (Date.now() >= endsAt) {
        clearInterval(timer);
        expire.current();
      }
    };
    const timer = setInterval(tick, 250);
    tick();
    return () => clearInterval(timer);
  }, [endsAt]);
  return endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000));
}

export const clock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
