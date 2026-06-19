import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createMockTasks, REVIEW_TASK_COUNT } from '../data/mockTasks';
import {
  applyHistoryEntry,
  createTaskFromDraft,
  draftMatchesTask,
  getAssigneeOptions,
  makeExternalChange,
  mergeTaskDraftWithRemote,
  mergePeople,
  pushHistory,
  removeHistoryEntry,
  replaceTask,
  statusLabel,
  taskToDraft,
  updateTaskFromDraft,
  type Filters,
  type HistoryEntry,
  type HistoryState,
  type Task,
  type TaskDraft,
  type TaskStatus,
} from './taskLogic';

export type ToastType = 'info' | 'success' | 'warning' | 'error';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

export interface PendingStatusUpdate {
  requestId: string;
  taskId: string;
  from: TaskStatus;
  to: TaskStatus;
  startedAt: string;
}

export interface RemoteEditor {
  taskId: string;
  user: string;
  expiresAt: number;
}

export interface ConflictState {
  taskId: string;
  baseTask: Task;
  localDraft: TaskDraft;
  remoteTask: Task;
  user: string;
  summary: string;
  receivedAt: string;
}

export type ModalMode = 'create' | 'edit' | null;

const EMPTY_HISTORY: HistoryState = { past: [], future: [] };
const API_DELAY_MS = 2000;
const API_FAILURE_RATE = 0.1;
const EXTERNAL_CHANGE_MIN_DELAY_MS = 10_000;
const EXTERNAL_CHANGE_MAX_DELAY_MS = 15_000;
const REMOTE_WORK_FINISH_DELAY_MS = 15_000;
const REMOTE_EDITOR_TTL_MS = 14_000;
const TOAST_LIMIT = 5;
const TOAST_TTL_MS = 5200;
const DEFAULT_DRAFT: TaskDraft = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  assignee: '',
  tags: [],
};

function createHistoryEntry(label: string, before: Task | null, after: Task | null): HistoryEntry {
  const taskId = (after ?? before)?.id;
  if (!taskId) throw new Error('Cannot create history entry without a task ID');
  return {
    id: `history-${crypto.randomUUID()}`,
    label,
    patches: [{ taskId, before, after }],
    timestamp: new Date().toISOString(),
  };
}

function randomDelay() {
  return (
    EXTERNAL_CHANGE_MIN_DELAY_MS +
    Math.floor(Math.random() * (EXTERNAL_CHANGE_MAX_DELAY_MS - EXTERNAL_CHANGE_MIN_DELAY_MS))
  );
}

function getInitialOnlineStatus() {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

type StatusMoveEntry = HistoryEntry & {
  patches: [{ taskId: string; before: Task; after: Task }];
};

function isStatusMoveEntry(entry: HistoryEntry): entry is StatusMoveEntry {
  const [patch] = entry.patches;

  return Boolean(
    entry.patches.length === 1 &&
      patch?.before &&
      patch.after &&
      patch.before.status !== patch.after.status,
  );
}

// Snapshot of all reactive values read by timer callbacks.
// Kept in sync with state after every render so async callbacks always
// see current values without those values appearing in callback dep arrays.
interface LatestSnapshot {
  tasks: Task[];
  history: HistoryState;
  pending: Record<string, PendingStatusUpdate>;
  editingTaskId: string | null;
  activeDraft: TaskDraft;
  modalMode: ModalMode;
  remoteEditors: Record<string, RemoteEditor>;
  assignees: string[];
}

export function useTaskBoard() {
  const [tasks, setTasks] = useState<Task[]>(() => createMockTasks(REVIEW_TASK_COUNT));
  const [assignees, setAssignees] = useState<string[]>(() =>
    getAssigneeOptions(createMockTasks(REVIEW_TASK_COUNT)),
  );
  const [taskDatasetSize, setTaskDatasetSize] = useState(REVIEW_TASK_COUNT);
  const [filters, setFilters] = useState<Filters>({
    assignee: 'all',
    priority: 'all',
    search: '',
  });
  const [history, setHistory] = useState<HistoryState>(EMPTY_HISTORY);
  const [pendingStatusUpdates, setPendingStatusUpdates] = useState<Record<string, PendingStatusUpdate>>({});
  const [remoteEditors, setRemoteEditors] = useState<Record<string, RemoteEditor>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [activeDraft, setActiveDraft] = useState<TaskDraft>(DEFAULT_DRAFT);
  const [conflict, setConflict] = useState<ConflictState | null>(null);
  const [isOnline, setIsOnline] = useState(getInitialOnlineStatus);

  // Single ref holding all values that async callbacks need to read.
  // Replaces 8 individual state-shadow refs and their corresponding sync effects.
  const latestRef = useRef<LatestSnapshot>({
    tasks,
    history,
    pending: pendingStatusUpdates,
    editingTaskId,
    activeDraft,
    modalMode,
    remoteEditors,
    assignees,
  });
  // No dependency array — runs after every render to keep the snapshot current.
  useEffect(() => {
    latestRef.current = {
      tasks,
      history,
      pending: pendingStatusUpdates,
      editingTaskId,
      activeDraft,
      modalMode,
      remoteEditors,
      assignees,
    };
  });

  // Stable snapshot of the task version that was open when the edit modal opened.
  // Intentionally NOT in latestRef — it should not update on remote changes.
  const editingBaseTaskRef = useRef<Task | null>(null);

  // Timer handles — these are not React state, so plain refs are correct.
  const externalChangeTimerRef = useRef<number | null>(null);
  const remoteWorkTimersRef = useRef<Record<string, number>>({});
  const remoteEditorTimersRef = useRef<Record<string, number>>({});
  const statusRequestTimersRef = useRef<Record<string, number>>({});
  const toastTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (externalChangeTimerRef.current) {
        window.clearTimeout(externalChangeTimerRef.current);
      }

      for (const timer of Object.values(remoteEditorTimersRef.current)) {
        window.clearTimeout(timer);
      }

      for (const timer of Object.values(remoteWorkTimersRef.current)) {
        window.clearTimeout(timer);
      }

      for (const timer of Object.values(statusRequestTimersRef.current)) {
        window.clearTimeout(timer);
      }

      for (const timer of Object.values(toastTimersRef.current)) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  // Stable wrappers kept for readability and consistent naming across callsites.
  const setTaskList = useCallback((nextTasks: Task[]) => {
    setTasks(nextTasks);
  }, []);

  const setHistoryState = useCallback((nextHistory: HistoryState) => {
    setHistory(nextHistory);
  }, []);

  const addToast = useCallback((toast: Omit<Toast, 'id'>) => {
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

  const rememberAssignees = useCallback((people: readonly string[]) => {
    setAssignees((current) => mergePeople(current, people));
  }, []);

  const recordHistory = useCallback(
    (entry: HistoryEntry) => {
      setHistoryState(pushHistory(latestRef.current.history, entry));
    },
    [setHistoryState],
  );

  const openCreateTask = useCallback(() => {
    setModalMode('create');
    setEditingTaskId(null);
    editingBaseTaskRef.current = null;
    setActiveDraft(DEFAULT_DRAFT);
    setConflict(null);
  }, []);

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
    [addToast],
  );

  const closeModal = useCallback(() => {
    setModalMode(null);
    setEditingTaskId(null);
    editingBaseTaskRef.current = null;
    setActiveDraft(DEFAULT_DRAFT);
    setConflict(null);
  }, []);

  const loadTaskDataset = useCallback(
    (total: number) => {
      const nextTasks = createMockTasks(total);

      for (const timer of Object.values(statusRequestTimersRef.current)) {
        window.clearTimeout(timer);
      }
      statusRequestTimersRef.current = {};

      for (const timer of Object.values(remoteEditorTimersRef.current)) {
        window.clearTimeout(timer);
      }
      remoteEditorTimersRef.current = {};

      for (const timer of Object.values(remoteWorkTimersRef.current)) {
        window.clearTimeout(timer);
      }
      remoteWorkTimersRef.current = {};

      setTaskDatasetSize(total);
      setTaskList(nextTasks);
      rememberAssignees(nextTasks.map((task) => task.assignee));
      setHistoryState(EMPTY_HISTORY);
      setPendingStatusUpdates({});
      setRemoteEditors({});
      closeModal();
      addToast({
        type: 'info',
        title: 'Task dataset loaded',
        message: `${total.toLocaleString()} tasks are now on the board.`,
      });
    },
    [addToast, closeModal, rememberAssignees, setHistoryState, setTaskList],
  );

  const saveActiveDraft = useCallback(() => {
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

    const handleCreateMode = () => {
      const task = createTaskFromDraft(draft);
      setTaskList([task, ...currentTasks]);
      rememberAssignees([task.assignee]);
      recordHistory(createHistoryEntry(`Create "${task.title}"`, null, task));
      addToast({ type: 'success', title: 'Task created', message: task.title });
      closeModal();
    };

    const handleEditMode = () => {
      if (!taskId) return;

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
    };

    if (currentModalMode === 'create') {
      handleCreateMode();
    } else if (currentModalMode === 'edit') {
      handleEditMode();
    }
  }, [addToast, closeModal, recordHistory, rememberAssignees, setTaskList]);

  const clearFilters = useCallback(() => {
    setFilters({ assignee: 'all', priority: 'all', search: '' });
  }, []);

  const removePendingStatus = useCallback((taskId: string) => {
    setPendingStatusUpdates((current) => {
      const next = { ...current };
      delete next[taskId];
      return next;
    });
  }, []);

  const clearStatusRequestTimer = useCallback((requestId: string) => {
    const timer = statusRequestTimersRef.current[requestId];
    if (timer) {
      window.clearTimeout(timer);
      delete statusRequestTimersRef.current[requestId];
    }
  }, []);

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
    [clearStatusRequestTimer, removePendingStatus],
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
    [addToast, removePendingStatus, setHistoryState, setTaskList],
  );

  const queueStatusRequest = useCallback(
    (requestId: string, before: Task, after: Task) => {
      statusRequestTimersRef.current[requestId] = window.setTimeout(
        () => resolveStatusRequest(requestId, before, after),
        API_DELAY_MS,
      );
    },
    [resolveStatusRequest],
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
    [addToast, queueStatusRequest, recordHistory, setTaskList],
  );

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
  }, [addToast, cancelPendingStatusRequest, setHistoryState, setTaskList]);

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
  }, [addToast, queueStatusRequest, setHistoryState, setTaskList]);

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      const modifier = event.metaKey || event.ctrlKey;
      if (!modifier || event.key.toLowerCase() !== 'z') {
        return;
      }

      event.preventDefault();
      if (event.shiftKey) {
        redo();
      } else {
        undo();
      }
    };

    window.addEventListener('keydown', handleKeydown);

    return () => window.removeEventListener('keydown', handleKeydown);
  }, [redo, undo]);

  const markRemoteEditor = useCallback((taskId: string, user: string) => {
    const existingTimer = remoteEditorTimersRef.current[taskId];
    if (existingTimer) {
      window.clearTimeout(existingTimer);
    }

    const expiresAt = Date.now() + REMOTE_EDITOR_TTL_MS;
    setRemoteEditors((current) => ({ ...current, [taskId]: { taskId, user, expiresAt } }));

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
  }, []);

  const clearRemoteEditor = useCallback((taskId: string) => {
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
  }, []);

  const finishExternalWork = useCallback(
    (taskId: string, user: string) => {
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

      const change = makeExternalChange(task, user, currentAssignees);
      const isEditingSameTask = currentEditingTaskId === taskId && currentModalMode === 'edit';

      clearRemoteEditor(taskId);
      rememberAssignees([change.task.assignee]);

      if (isEditingSameTask) {
        const baseTask = editingBaseTaskRef.current;
        const hasLocalEdits = baseTask ? !draftMatchesTask(currentDraft, baseTask) : true;

        if (hasLocalEdits) {
          setConflict({
            taskId,
            baseTask: baseTask ?? task,
            localDraft: currentDraft,
            remoteTask: change.task,
            user,
            summary: change.summary,
            receivedAt: new Date().toISOString(),
          });
          addToast({
            type: 'warning',
            title: 'Editing conflict',
            message: `${user} finished changes while you were editing.`,
          });
          return;
        }

        setTaskList(replaceTask(currentTasks, change.task));
        addToast({
          type: 'warning',
          title: 'New version available',
          message: `${user} finished editing this task. Saving local edits will ask you to resolve the conflict.`,
        });
        return;
      }

      setTaskList(replaceTask(currentTasks, change.task));
      addToast({
        type: 'info',
        title: 'External update',
        message: `${user} ${change.summary}.`,
      });
    },
    [addToast, clearRemoteEditor, rememberAssignees, setTaskList],
  );

  const simulateExternalChange = useCallback(() => {
    const { tasks: currentTasks, assignees: currentAssignees } = latestRef.current;

    if (!currentTasks.length) {
      return;
    }

    const taskPool = currentTasks.filter((task) => !remoteWorkTimersRef.current[task.id]);
    if (!taskPool.length) {
      return;
    }

    const task = taskPool[Math.floor(Math.random() * taskPool.length)];
    if (!currentAssignees.length) {
      return;
    }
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
  }, [addToast, finishExternalWork, markRemoteEditor]);

  useEffect(() => {
    const schedule = () => {
      externalChangeTimerRef.current = window.setTimeout(() => {
        simulateExternalChange();
        schedule();
      }, randomDelay());
    };

    schedule();

    return () => {
      if (externalChangeTimerRef.current) {
        window.clearTimeout(externalChangeTimerRef.current);
        externalChangeTimerRef.current = null;
      }
    };
  }, [simulateExternalChange]);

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
  }, [addToast, closeModal, conflict, recordHistory, rememberAssignees, setTaskList]);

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
  }, [addToast, closeModal, conflict, rememberAssignees, setTaskList]);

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
  }, [addToast, closeModal, conflict, recordHistory, rememberAssignees, setTaskList]);

  const nextUndoLabel = history.past[history.past.length - 1]?.label;
  const nextRedoLabel = history.future[0]?.label;
  const activeTask = useMemo(
    () => (editingTaskId ? tasks.find((task) => task.id === editingTaskId) ?? null : null),
    [editingTaskId, tasks],
  );

  return useMemo(
    () => ({
      tasks,
      assignees,
      taskDatasetSize,
      filters,
      setFilters,
      clearFilters,
      loadTaskDataset,
      pendingStatusUpdates,
      remoteEditors,
      toasts,
      removeToast,
      modalMode,
      activeTask,
      activeDraft,
      setActiveDraft,
      openCreateTask,
      openEditTask,
      closeModal,
      saveActiveDraft,
      moveTask,
      undo,
      redo,
      nextUndoLabel,
      nextRedoLabel,
      conflict,
      keepLocalConflict,
      takeRemoteConflict,
      mergeConflict,
      isOnline,
    }),
    [
      assignees,
      activeDraft,
      activeTask,
      clearFilters,
      closeModal,
      conflict,
      filters,
      isOnline,
      keepLocalConflict,
      loadTaskDataset,
      mergeConflict,
      modalMode,
      moveTask,
      nextRedoLabel,
      nextUndoLabel,
      openCreateTask,
      openEditTask,
      pendingStatusUpdates,
      redo,
      remoteEditors,
      removeToast,
      saveActiveDraft,
      takeRemoteConflict,
      taskDatasetSize,
      tasks,
      toasts,
      undo,
    ],
  );
}
