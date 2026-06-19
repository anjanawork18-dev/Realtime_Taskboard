import {
  EXTERNAL_CHANGE_MAX_DELAY_MS,
  EXTERNAL_CHANGE_MIN_DELAY_MS,
} from '../remote-collaboration/remoteCollaborationConfig';

export type TimerRegistry = Record<string, number>;

export function clearTimerRegistry(timers: TimerRegistry): void {
  for (const [key, timer] of Object.entries(timers)) {
    window.clearTimeout(timer);
    delete timers[key];
  }
}

export function randomExternalChangeDelay(): number {
  return (
    EXTERNAL_CHANGE_MIN_DELAY_MS +
    Math.floor(Math.random() * (EXTERNAL_CHANGE_MAX_DELAY_MS - EXTERNAL_CHANGE_MIN_DELAY_MS))
  );
}
