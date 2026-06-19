import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { applyHistoryEntry, type HistoryState, type Task } from '../../domain';
import type { LatestSnapshotRef } from '../board-controller/latestBoardSnapshot';
import type { ToastInput } from '../notifications/toastTypes';
import type { PendingStatusUpdate } from '../status-sync/pendingStatusTypes';
import { isStatusMoveEntry } from './createTaskHistoryEntry';

interface BoardHistoryActionOptions {
  latestRef: LatestSnapshotRef;
  cancelPendingStatusRequest: (requestId: string) => void;
  queueStatusRequest: (requestId: string, before: Task, after: Task) => void;
  setTaskList: (nextTasks: Task[]) => void;
  setHistoryState: (nextHistory: HistoryState) => void;
  setPendingStatusUpdates: Dispatch<SetStateAction<Record<string, PendingStatusUpdate>>>;
  addToast: (toast: ToastInput) => void;
}

export function useBoardHistoryActions({
  latestRef,
  cancelPendingStatusRequest,
  queueStatusRequest,
  setTaskList,
  setHistoryState,
  setPendingStatusUpdates,
  addToast,
}: BoardHistoryActionOptions) {
  const undo = useCallback(() => {
    const { history: currentHistory, tasks: currentTasks } = latestRef.current;
    const entry = currentHistory.past[currentHistory.past.length - 1];
    if (!entry) {
      return;
    }

    const nextHistory = {
      past: currentHistory.past.slice(0, -1),
      future: [entry, ...currentHistory.future],
    };
    cancelPendingStatusRequest(entry.id);
    setTaskList(applyHistoryEntry(currentTasks, entry, 'undo'));
    setHistoryState(nextHistory);
    addToast({ type: 'info', title: 'Undone', message: entry.label });
  }, [addToast, cancelPendingStatusRequest, latestRef, setHistoryState, setTaskList]);

  const redo = useCallback(() => {
    const { history: currentHistory, tasks: currentTasks } = latestRef.current;
    const entry = currentHistory.future[0];
    if (!entry) {
      return;
    }

    const nextHistory = {
      past: [...currentHistory.past, entry],
      future: currentHistory.future.slice(1),
    };
    setTaskList(applyHistoryEntry(currentTasks, entry, 'redo'));
    setHistoryState(nextHistory);

    if (isStatusMoveEntry(entry)) {
      const [patch] = entry.patches;

      setPendingStatusUpdates((current) => ({
        ...current,
        [patch.taskId]: {
          requestId: entry.id,
          taskId: patch.taskId,
          from: patch.before.status,
          to: patch.after.status,
          startedAt: new Date().toISOString(),
        },
      }));

      queueStatusRequest(entry.id, patch.before, patch.after);
    }

    addToast({ type: 'info', title: 'Redone', message: entry.label });
  }, [addToast, latestRef, queueStatusRequest, setHistoryState, setPendingStatusUpdates, setTaskList]);

  return {
    undo,
    redo,
  };
}
