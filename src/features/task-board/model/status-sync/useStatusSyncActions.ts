import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import {
  removeHistoryEntry,
  replaceTask,
  statusLabel,
  type HistoryEntry,
  type HistoryState,
  type Task,
  type TaskStatus,
} from '../../domain';
import type { LatestSnapshotRef } from '../board-controller/latestBoardSnapshot';
import type { ToastInput } from '../notifications/toastTypes';
import type { TimerRegistry } from '../timers/timerRegistry';
import type { PendingStatusUpdate } from './pendingStatusTypes';
import { API_DELAY_MS, API_FAILURE_RATE } from './statusSyncConfig';

interface StatusSyncActionOptions {
  latestRef: LatestSnapshotRef;
  statusRequestTimersRef: MutableRefObject<TimerRegistry>;
  setPendingStatusUpdates: Dispatch<SetStateAction<Record<string, PendingStatusUpdate>>>;
  setTaskList: (nextTasks: Task[]) => void;
  setHistoryState: (nextHistory: HistoryState) => void;
  recordHistory: (entry: HistoryEntry) => void;
  addToast: (toast: ToastInput) => void;
}

export function useStatusSyncActions({
  latestRef,
  statusRequestTimersRef,
  setPendingStatusUpdates,
  setTaskList,
  setHistoryState,
  recordHistory,
  addToast,
}: StatusSyncActionOptions) {
  const removePendingStatus = useCallback(
    (taskId: string) => {
      setPendingStatusUpdates((current) => {
        const next = { ...current };
        delete next[taskId];
        return next;
      });
    },
    [setPendingStatusUpdates],
  );

  const clearStatusRequestTimer = useCallback(
    (requestId: string) => {
      const timer = statusRequestTimersRef.current[requestId];
      if (timer) {
        window.clearTimeout(timer);
        delete statusRequestTimersRef.current[requestId];
      }
    },
    [statusRequestTimersRef],
  );

  const cancelPendingStatusRequest = useCallback(
    (requestId: string) => {
      clearStatusRequestTimer(requestId);

      const pending = Object.values(latestRef.current.pending).find(
        (item) => item.requestId === requestId,
      );
      if (pending) {
        removePendingStatus(pending.taskId);
      }
    },
    [clearStatusRequestTimer, latestRef, removePendingStatus],
  );

  const resolveStatusRequest = useCallback(
    (requestId: string, before: Task, after: Task) => {
      delete statusRequestTimersRef.current[requestId];

      const { pending, tasks: currentTasks, history: currentHistory } = latestRef.current;
      const pendingEntry = pending[after.id];

      if (!pendingEntry || pendingEntry.requestId !== requestId) {
        return;
      }

      const failed = Math.random() < API_FAILURE_RATE;
      removePendingStatus(after.id);

      if (failed) {
        const current = currentTasks.find((task) => task.id === after.id);
        if (current) {
          const rolledBack = {
            ...current,
            status: before.status,
            updatedAt: new Date().toISOString(),
            version: current.version + 1,
          };
          setTaskList(replaceTask(currentTasks, rolledBack));
        }

        setHistoryState(removeHistoryEntry(currentHistory, requestId));
        addToast({
          type: 'error',
          title: 'Status update failed',
          message: `"${after.title}" was rolled back to ${statusLabel(before.status)}.`,
        });
        return;
      }

      addToast({
        type: 'success',
        title: 'Status synced',
        message: `"${after.title}" is now ${statusLabel(after.status)}.`,
      });
    },
    [addToast, latestRef, removePendingStatus, setHistoryState, setTaskList, statusRequestTimersRef],
  );

  const queueStatusRequest = useCallback(
    (requestId: string, before: Task, after: Task) => {
      statusRequestTimersRef.current[requestId] = window.setTimeout(
        () => resolveStatusRequest(requestId, before, after),
        API_DELAY_MS,
      );
    },
    [resolveStatusRequest, statusRequestTimersRef],
  );

  const moveTask = useCallback(
    (taskId: string, nextStatus: TaskStatus) => {
      const { tasks: currentTasks, pending } = latestRef.current;
      const before = currentTasks.find((task) => task.id === taskId);

      if (!before || before.status === nextStatus) {
        return;
      }

      if (pending[taskId]) {
        addToast({
          type: 'warning',
          title: 'Status still syncing',
          message: 'Wait for the current status change to finish before moving this task again.',
        });
        return;
      }

      const requestId = `status-${crypto.randomUUID()}`;
      const after: Task = {
        ...before,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
        version: before.version + 1,
      };
      const nextTasks = replaceTask(currentTasks, after);
      const entry: HistoryEntry = {
        id: requestId,
        label: `Move "${before.title}" to ${statusLabel(nextStatus)}`,
        patches: [{ taskId: before.id, before, after }],
        timestamp: new Date().toISOString(),
      };

      setTaskList(nextTasks);
      recordHistory(entry);
      setPendingStatusUpdates((current) => ({
        ...current,
        [taskId]: {
          requestId,
          taskId,
          from: before.status,
          to: nextStatus,
          startedAt: new Date().toISOString(),
        },
      }));

      queueStatusRequest(requestId, before, after);
    },
    [addToast, latestRef, queueStatusRequest, recordHistory, setPendingStatusUpdates, setTaskList],
  );

  return {
    cancelPendingStatusRequest,
    moveTask,
    queueStatusRequest,
  };
}
