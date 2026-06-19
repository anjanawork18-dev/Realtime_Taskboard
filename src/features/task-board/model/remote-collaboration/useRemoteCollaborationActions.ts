import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import {
  draftMatchesTask,
  makeExternalChange,
  replaceTask,
  type Task,
  type TaskDraft,
} from '../../domain';
import {
  REMOTE_EDITOR_TTL_MS,
  REMOTE_WORK_FINISH_DELAY_MS,
} from './remoteCollaborationConfig';
import type { LatestSnapshotRef } from '../board-controller/latestBoardSnapshot';
import type { ConflictState } from '../conflict-resolution/conflictTypes';
import type { ToastInput } from '../notifications/toastTypes';
import type { TimerRegistry } from '../timers/timerRegistry';
import type { RemoteEditor } from './remoteEditorTypes';

interface RemoteCollaborationActionOptions {
  latestRef: LatestSnapshotRef;
  editingBaseTaskRef: MutableRefObject<Task | null>;
  remoteEditorTimersRef: MutableRefObject<TimerRegistry>;
  remoteWorkTimersRef: MutableRefObject<TimerRegistry>;
  setRemoteEditors: Dispatch<SetStateAction<Record<string, RemoteEditor>>>;
  setConflict: Dispatch<SetStateAction<ConflictState | null>>;
  setTaskList: (nextTasks: Task[]) => void;
  rememberAssignees: (people: readonly string[]) => void;
  addToast: (toast: ToastInput) => void;
}

export function useRemoteCollaborationActions({
  latestRef,
  editingBaseTaskRef,
  remoteEditorTimersRef,
  remoteWorkTimersRef,
  setRemoteEditors,
  setConflict,
  setTaskList,
  rememberAssignees,
  addToast,
}: RemoteCollaborationActionOptions) {
  const markRemoteEditor = useCallback(
    (taskId: string, user: string) => {
      const editorUser = user;
      const existingTimer = remoteEditorTimersRef.current[taskId];
      if (existingTimer) {
        window.clearTimeout(existingTimer);
      }

      const expiresAt = Date.now() + REMOTE_EDITOR_TTL_MS;
      setRemoteEditors((current) => ({ ...current, [taskId]: { taskId, user: editorUser, expiresAt } }));

      remoteEditorTimersRef.current[taskId] = window.setTimeout(() => {
        setRemoteEditors((current) => {
          const editor = current[taskId];
          if (!editor || editor.expiresAt !== expiresAt) {
            return current;
          }

          const next = { ...current };
          delete next[taskId];
          return next;
        });
        delete remoteEditorTimersRef.current[taskId];
      }, REMOTE_EDITOR_TTL_MS);
    },
    [remoteEditorTimersRef, setRemoteEditors],
  );

  const clearRemoteEditor = useCallback(
    (taskId: string) => {
      const timer = remoteEditorTimersRef.current[taskId];
      if (timer) {
        window.clearTimeout(timer);
        delete remoteEditorTimersRef.current[taskId];
      }

      setRemoteEditors((current) => {
        if (!current[taskId]) {
          return current;
        }

        const next = { ...current };
        delete next[taskId];
        return next;
      });
    },
    [remoteEditorTimersRef, setRemoteEditors],
  );

  const finishExternalWork = useCallback(
    (taskId: string, user: string) => {
      const remoteUser = user;
      delete remoteWorkTimersRef.current[taskId];

      const {
        tasks: currentTasks,
        editingTaskId: currentEditingTaskId,
        modalMode: currentModalMode,
        activeDraft: currentDraft,
        assignees: currentAssignees,
      } = latestRef.current;

      const task = currentTasks.find((item) => item.id === taskId);
      if (!task) {
        clearRemoteEditor(taskId);
        return;
      }

      const change = makeExternalChange(task, remoteUser, currentAssignees);
      const isEditingSameTask = currentEditingTaskId === taskId && currentModalMode === 'edit';

      clearRemoteEditor(taskId);
      rememberAssignees([change.task.assignee]);

      if (isEditingSameTask) {
        const baseTask = editingBaseTaskRef.current;
        const hasLocalEdits = hasDraftChanged(currentDraft, baseTask ?? task);

        if (hasLocalEdits) {
          setConflict({
            taskId,
            baseTask: baseTask ?? task,
            localDraft: currentDraft,
            remoteTask: change.task,
            user: remoteUser,
            summary: change.summary,
            receivedAt: new Date().toISOString(),
          });
          addToast({
            type: 'warning',
            title: 'Editing conflict',
            message: `${remoteUser} finished changes while you were editing.`,
          });
          return;
        }

        setTaskList(replaceTask(currentTasks, change.task));
        addToast({
          type: 'warning',
          title: 'New version available',
          message: `${remoteUser} finished editing this task. Saving local edits will ask you to resolve the conflict.`,
        });
        return;
      }

      setTaskList(replaceTask(currentTasks, change.task));
      addToast({
        type: 'info',
        title: 'External update',
        message: `${remoteUser} ${change.summary}.`,
      });
    },
    [
      addToast,
      clearRemoteEditor,
      editingBaseTaskRef,
      latestRef,
      rememberAssignees,
      remoteWorkTimersRef,
      setConflict,
      setTaskList,
    ],
  );

  const simulateExternalChange = useCallback(() => {
    const { tasks: currentTasks, assignees: currentAssignees } = latestRef.current;

    if (!currentTasks.length) {
      return;
    }

    const taskPool = currentTasks.filter((task) => !remoteWorkTimersRef.current[task.id]);
    if (!taskPool.length || !currentAssignees.length) {
      return;
    }

    const task = taskPool[Math.floor(Math.random() * taskPool.length)];
    const user = currentAssignees[Math.floor(Math.random() * currentAssignees.length)];

    markRemoteEditor(task.id, user);
    addToast({
      type: 'info',
      title: 'Collaborator editing',
      message: `${user} started editing "${task.title}".`,
    });

    remoteWorkTimersRef.current[task.id] = window.setTimeout(
      () => finishExternalWork(task.id, user),
      REMOTE_WORK_FINISH_DELAY_MS,
    );
  }, [addToast, finishExternalWork, latestRef, markRemoteEditor, remoteWorkTimersRef]);

  return {
    simulateExternalChange,
  };
}

function hasDraftChanged(draft: TaskDraft, baseTask: Task): boolean {
  return !draftMatchesTask(draft, baseTask);
}
