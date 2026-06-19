import { useCallback, type Dispatch, type SetStateAction } from 'react';
import {
  mergeTaskDraftWithRemote,
  replaceTask,
  updateTaskFromDraft,
  type HistoryEntry,
  type Task,
} from '../../domain';
import type { LatestSnapshotRef } from '../board-controller/latestBoardSnapshot';
import type { ToastInput } from '../notifications/toastTypes';
import { createHistoryEntry } from '../task-history/createTaskHistoryEntry';
import type { ConflictState } from './conflictTypes';

interface ConflictActionOptions {
  conflict: ConflictState | null;
  latestRef: LatestSnapshotRef;
  setConflict: Dispatch<SetStateAction<ConflictState | null>>;
  setTaskList: (nextTasks: Task[]) => void;
  rememberAssignees: (people: readonly string[]) => void;
  recordHistory: (entry: HistoryEntry) => void;
  addToast: (toast: ToastInput) => void;
  closeModal: () => void;
}

export function useConflictActions({
  conflict,
  latestRef,
  setConflict,
  setTaskList,
  rememberAssignees,
  recordHistory,
  addToast,
  closeModal,
}: ConflictActionOptions) {
  const keepLocalConflict = useCallback(() => {
    if (!conflict) {
      return;
    }

    const { tasks: currentTasks, activeDraft: currentDraft } = latestRef.current;
    const before = currentTasks.find((task) => task.id === conflict.taskId);
    if (!before) {
      setConflict(null);
      return;
    }

    const after = updateTaskFromDraft(before, currentDraft);
    setTaskList(replaceTask(currentTasks, after));
    rememberAssignees([after.assignee]);
    recordHistory(createHistoryEntry(`Keep local edits for "${after.title}"`, before, after));
    addToast({ type: 'success', title: 'Local edits kept', message: after.title });
    setConflict(null);
    closeModal();
  }, [addToast, closeModal, conflict, latestRef, recordHistory, rememberAssignees, setConflict, setTaskList]);

  const takeRemoteConflict = useCallback(() => {
    if (!conflict) {
      return;
    }

    const { tasks: currentTasks } = latestRef.current;
    setTaskList(replaceTask(currentTasks, conflict.remoteTask));
    rememberAssignees([conflict.remoteTask.assignee]);
    addToast({ type: 'info', title: 'Remote changes applied', message: conflict.remoteTask.title });
    setConflict(null);
    closeModal();
  }, [addToast, closeModal, conflict, latestRef, rememberAssignees, setConflict, setTaskList]);

  const mergeConflict = useCallback(() => {
    if (!conflict) {
      return;
    }

    const { tasks: currentTasks, activeDraft: currentDraft } = latestRef.current;
    const before = currentTasks.find((task) => task.id === conflict.taskId);
    if (!before) {
      setConflict(null);
      return;
    }

    const after = mergeTaskDraftWithRemote(currentDraft, conflict.remoteTask);
    setTaskList(replaceTask(currentTasks, after));
    rememberAssignees([after.assignee]);
    recordHistory(createHistoryEntry(`Merge conflict for "${after.title}"`, before, after));
    addToast({ type: 'success', title: 'Changes merged', message: after.title });
    setConflict(null);
    closeModal();
  }, [addToast, closeModal, conflict, latestRef, recordHistory, rememberAssignees, setConflict, setTaskList]);

  return {
    keepLocalConflict,
    takeRemoteConflict,
    mergeConflict,
  };
}
