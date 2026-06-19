import { useEffect, type MutableRefObject } from 'react';
import { clearTimerRegistry, type TimerRegistry } from './timerRegistry';

interface TimerCleanupOptions {
  remoteEditorTimersRef: MutableRefObject<TimerRegistry>;
  remoteWorkTimersRef: MutableRefObject<TimerRegistry>;
  statusRequestTimersRef: MutableRefObject<TimerRegistry>;
}

export function useTaskBoardTimerCleanup({
  remoteEditorTimersRef,
  remoteWorkTimersRef,
  statusRequestTimersRef,
}: TimerCleanupOptions): void {
  useEffect(() => {
    return () => {
      clearTimerRegistry(remoteEditorTimersRef.current);
      clearTimerRegistry(remoteWorkTimersRef.current);
      clearTimerRegistry(statusRequestTimersRef.current);
    };
  }, [remoteEditorTimersRef, remoteWorkTimersRef, statusRequestTimersRef]);
}
