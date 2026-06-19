import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { taskToDraft, type Task, type TaskDraft } from '../../domain';
import type { LatestSnapshotRef } from '../board-controller/latestBoardSnapshot';
import type { ConflictState } from '../conflict-resolution/conflictTypes';
import type { ToastInput } from '../notifications/toastTypes';
import { DEFAULT_DRAFT } from './defaultTaskDraft';
import type { ModalMode } from './taskModalTypes';

interface TaskModalActionOptions {
  latestRef: LatestSnapshotRef;
  editingBaseTaskRef: MutableRefObject<Task | null>;
  setModalMode: Dispatch<SetStateAction<ModalMode>>;
  setEditingTaskId: Dispatch<SetStateAction<string | null>>;
  setActiveDraft: Dispatch<SetStateAction<TaskDraft>>;
  setConflict: Dispatch<SetStateAction<ConflictState | null>>;
  addToast: (toast: ToastInput) => void;
}

export function useTaskModalActions({
  latestRef,
  editingBaseTaskRef,
  setModalMode,
  setEditingTaskId,
  setActiveDraft,
  setConflict,
  addToast,
}: TaskModalActionOptions) {
  const openCreateTask = useCallback(() => {
    setModalMode('create');
    setEditingTaskId(null);
    editingBaseTaskRef.current = null;
    setActiveDraft(DEFAULT_DRAFT);
    setConflict(null);
  }, [editingBaseTaskRef, setActiveDraft, setConflict, setEditingTaskId, setModalMode]);

  const openEditTask = useCallback(
    (taskId: string) => {
      const { remoteEditors: editors, tasks: currentTasks } = latestRef.current;
      const remoteEditor = editors[taskId];

      if (remoteEditor && remoteEditor.expiresAt > Date.now()) {
        addToast({
          type: 'warning',
          title: `${remoteEditor.user} is editing this task`,
          message: 'You can still open it; conflicts will be handled if their changes arrive.',
        });
      }

      const task = currentTasks.find((item) => item.id === taskId);
      if (!task) {
        return;
      }

      setModalMode('edit');
      setEditingTaskId(taskId);
      editingBaseTaskRef.current = task;
      setActiveDraft(taskToDraft(task));
      setConflict(null);
    },
    [addToast, editingBaseTaskRef, latestRef, setActiveDraft, setConflict, setEditingTaskId, setModalMode],
  );

  const closeModal = useCallback(() => {
    setModalMode(null);
    setEditingTaskId(null);
    editingBaseTaskRef.current = null;
    setActiveDraft(DEFAULT_DRAFT);
    setConflict(null);
  }, [editingBaseTaskRef, setActiveDraft, setConflict, setEditingTaskId, setModalMode]);

  return {
    openCreateTask,
    openEditTask,
    closeModal,
  };
}
