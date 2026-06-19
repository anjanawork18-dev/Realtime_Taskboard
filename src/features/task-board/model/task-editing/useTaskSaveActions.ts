import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import {
  createTaskFromDraft,
  draftMatchesTask,
  replaceTask,
  taskToDraft,
  updateTaskFromDraft,
  type HistoryEntry,
  type Task,
  type TaskDraft,
} from '../../domain';
import type { LatestSnapshotRef } from '../board-controller/latestBoardSnapshot';
import type { ConflictState } from '../conflict-resolution/conflictTypes';
import type { ToastInput } from '../notifications/toastTypes';
import { createHistoryEntry } from '../task-history/createTaskHistoryEntry';

interface TaskSaveActionOptions {
  latestRef: LatestSnapshotRef;
  editingBaseTaskRef: MutableRefObject<Task | null>;
  setTaskList: (nextTasks: Task[]) => void;
  setActiveDraft: Dispatch<SetStateAction<TaskDraft>>;
  setConflict: Dispatch<SetStateAction<ConflictState | null>>;
  rememberAssignees: (people: readonly string[]) => void;
  recordHistory: (entry: HistoryEntry) => void;
  addToast: (toast: ToastInput) => void;
  closeModal: () => void;
}

export function useTaskSaveActions({
  latestRef,
  editingBaseTaskRef,
  setTaskList,
  setActiveDraft,
  setConflict,
  rememberAssignees,
  recordHistory,
  addToast,
  closeModal,
}: TaskSaveActionOptions) {
  return useCallback(() => {
    const {
      activeDraft: draft,
      tasks: currentTasks,
      editingTaskId: taskId,
      remoteEditors: editors,
      modalMode: currentModalMode,
    } = latestRef.current;

    if (!draft.title.trim() || !draft.description.trim() || !draft.assignee.trim()) {
      addToast({
        type: 'error',
        title: 'Missing required fields',
        message: 'Title, description, and assignee are required.',
      });
      return;
    }

    if (currentModalMode === 'create') {
      const task = createTaskFromDraft(draft);
      setTaskList([task, ...currentTasks]);
      rememberAssignees([task.assignee]);
      recordHistory(createHistoryEntry(`Create "${task.title}"`, null, task));
      addToast({ type: 'success', title: 'Task created', message: task.title });
      closeModal();
      return;
    }

    if (currentModalMode !== 'edit' || !taskId) {
      return;
    }

    const before = currentTasks.find((task) => task.id === taskId);
    if (!before) {
      closeModal();
      return;
    }

    const baseTask = editingBaseTaskRef.current;
    const draftChangedFromBase = baseTask ? !draftMatchesTask(draft, baseTask) : true;
    const taskChangedAfterOpen = Boolean(baseTask && before.version !== baseTask.version);

    if (baseTask && taskChangedAfterOpen && draftChangedFromBase) {
      const remoteEditor = editors[before.id];
      setConflict({
        taskId: before.id,
        baseTask,
        localDraft: draft,
        remoteTask: before,
        user: remoteEditor?.user ?? 'A collaborator',
        summary: `updated "${before.title}" after you opened it`,
        receivedAt: new Date().toISOString(),
      });
      addToast({
        type: 'warning',
        title: 'Editing conflict',
        message: 'This task changed after you opened it. Review the versions before saving.',
      });
      return;
    }

    if (baseTask && taskChangedAfterOpen) {
      editingBaseTaskRef.current = before;
      setActiveDraft(taskToDraft(before));
      addToast({
        type: 'info',
        title: 'Task refreshed',
        message: 'The latest version was loaded because your draft had no local edits.',
      });
      return;
    }

    const after = updateTaskFromDraft(before, draft);
    setTaskList(replaceTask(currentTasks, after));
    rememberAssignees([after.assignee]);
    recordHistory(createHistoryEntry(`Edit "${after.title}"`, before, after));
    addToast({ type: 'success', title: 'Task updated', message: after.title });
    closeModal();
  }, [
    addToast,
    closeModal,
    editingBaseTaskRef,
    latestRef,
    recordHistory,
    rememberAssignees,
    setActiveDraft,
    setConflict,
    setTaskList,
  ]);
}
