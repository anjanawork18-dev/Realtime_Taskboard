import { useCallback, useEffect, useRef, useState } from 'react';
import { clearTimerRegistry } from '../timers/timerRegistry';
import { TOAST_LIMIT, TOAST_TTL_MS } from './toastConfig';
import type { Toast, ToastInput } from './toastTypes';

export function useBoardToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    return () => clearTimerRegistry(toastTimersRef.current);
  }, []);

  const addToast = useCallback((toast: ToastInput) => {
    const id = `toast-${crypto.randomUUID()}`;
    setToasts((current) => [{ id, ...toast }, ...current].slice(0, TOAST_LIMIT));

    toastTimersRef.current[id] = window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
      delete toastTimersRef.current[id];
    }, TOAST_TTL_MS);
  }, []);

  const removeToast = useCallback((toastId: string) => {
    const timer = toastTimersRef.current[toastId];
    if (timer) {
      window.clearTimeout(timer);
      delete toastTimersRef.current[toastId];
    }

    setToasts((current) => current.filter((item) => item.id !== toastId));
  }, []);

  return {
    toasts,
    addToast,
    removeToast,
  };
}
