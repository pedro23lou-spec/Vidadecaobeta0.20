import { useCallback, useEffect, useRef } from 'react';

export const DEFAULT_MENU_OPEN_COOLDOWN_MS = 750;

/**
 * Prevents accidental double-taps right after any menu, modal, or popover opens
 * (0.5s–1s grace period, defaulting to 750ms) without visually disabling controls.
 */
export function useMenuOpenGuard(
  isOpen: boolean,
  cooldownMs: number = DEFAULT_MENU_OPEN_COOLDOWN_MS,
  resetKey?: string | number | null
) {
  const readyAtRef = useRef<number>(0);
  const prevOpenRef = useRef<boolean>(false);
  const prevResetKeyRef = useRef<string | number | null | undefined>(resetKey);

  if (isOpen && (!prevOpenRef.current || resetKey !== prevResetKeyRef.current)) {
    readyAtRef.current = Date.now() + cooldownMs;
  }
  if (!isOpen && prevOpenRef.current) {
    readyAtRef.current = 0;
  }
  prevOpenRef.current = isOpen;
  prevResetKeyRef.current = resetKey;

  useEffect(() => {
    if (isOpen) {
      readyAtRef.current = Math.max(readyAtRef.current, Date.now() + cooldownMs);
    }
  }, [isOpen, cooldownMs, resetKey]);

  const arm = useCallback(
    (customMs?: number) => {
      readyAtRef.current = Date.now() + (customMs ?? cooldownMs);
    },
    [cooldownMs]
  );

  const isGuarded = useCallback(() => {
    return Date.now() < readyAtRef.current;
  }, []);

  const guard = useCallback(
    <Args extends unknown[]>(fn: (...args: Args) => void) =>
      (...args: Args) => {
        if (Date.now() < readyAtRef.current) return;
        fn(...args);
      },
    []
  );

  return { isGuarded, guard, arm };
}
