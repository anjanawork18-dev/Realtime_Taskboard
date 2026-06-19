import { useEffect, type MutableRefObject } from 'react';
import { randomExternalChangeDelay } from '../timers/timerRegistry';

export function useExternalChangeScheduler(
  externalChangeTimerRef: MutableRefObject<number | null>,
  simulateExternalChange: () => void,
): void {
  useEffect(() => {
    const schedule = () => {
      externalChangeTimerRef.current = window.setTimeout(() => {
        simulateExternalChange();
        schedule();
      }, randomExternalChangeDelay());
    };

    schedule();

    return () => {
      if (externalChangeTimerRef.current) {
        window.clearTimeout(externalChangeTimerRef.current);
        externalChangeTimerRef.current = null;
      }
    };
  }, [externalChangeTimerRef, simulateExternalChange]);
}
