import { useCallback, useMemo, useRef, useState } from 'react';
import {
  createMockTasks,
  REVIEW_TASK_COUNT,
} from '../../data';
import {
  getAssigneeOptions,
  mergePeople,
  pushHistory,
  type Filters,
  type HistoryEntry,
  type HistoryState,
  type Task,
  type TaskDraft,
} from '../../domain';
import type { ConflictState } from '../conflict-resolution/conflictTypes';
import { useConflictActions } from '../conflict-resolution/useConflictActions';
import { useOnlineStatus } from '../network-status/useOnlineStatus';
import { useBoardToasts } from '../notifications/useBoardToasts';
import type { RemoteEditor } from '../remote-collaboration/remoteEditorTypes';
import { useExternalChangeScheduler } from '../remote-collaboration/useExternalChangeScheduler';
import { useRemoteCollaborationActions } from '../remote-collaboration/useRemoteCollaborationActions';
import type { PendingStatusUpdate } from '../status-sync/pendingStatusTypes';
import { useStatusSyncActions } from '../status-sync/useStatusSyncActions';
import { DEFAULT_DRAFT } from '../task-editing/defaultTaskDraft';
import type { ModalMode } from '../task-editing/taskModalTypes';
import { useTaskModalActions } from '../task-editing/useTaskModalActions';
import { useTaskSaveActions } from '../task-editing/useTaskSaveActions';
import { EMPTY_HISTORY } from '../task-history/emptyHistoryState';
import { useBoardHistoryActions } from '../task-history/useBoardHistoryActions';
import { useHistoryShortcuts } from '../task-history/useHistoryShortcuts';
import { useTaskBoardTimerCleanup } from '../timers/useTaskBoardTimerCleanup';
import { useLatestBoardSnapshot } from './latestBoardSnapshot';

export function useTaskBoard() {
  const initialTasksRef = useRef<Task[] | null>(null);
  const getInitialTasks = () => {
    initialTasksRef.current ??= createMockTasks(REVIEW_TASK_COUNT);
    return initialTasksRef.current;
  };

  const [tasks, setTasks] = useState<Task[]>(getInitialTasks);
  const [assignees, setAssignees] = useState<string[]>(() => getAssigneeOptions(getInitialTasks()));
  const [filters, setFilters] = useState<Filters>({
    assignee: 'all',
    priority: 'all',
    search: '',
  });
  const [history, setHistory] = useState<HistoryState>(EMPTY_HISTORY);
  const [pendingStatusUpdates, setPendingStatusUpdates] = useState<Record<string, PendingStatusUpdate>>({});
  const [remoteEditors, setRemoteEditors] = useState<Record<string, RemoteEditor>>({});
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [activeDraft, setActiveDraft] = useState<TaskDraft>(DEFAULT_DRAFT);
  const [conflict, setConflict] = useState<ConflictState | null>(null);

  const latestRef = useLatestBoardSnapshot({
    tasks,
    history,
    pending: pendingStatusUpdates,
    editingTaskId,
    activeDraft,
    modalMode,
    remoteEditors,
    assignees,
  });

  const editingBaseTaskRef = useRef<Task | null>(null);
  const externalChangeTimerRef = useRef<number | null>(null);
  const remoteWorkTimersRef = useRef<Record<string, number>>({});
  const remoteEditorTimersRef = useRef<Record<string, number>>({});
  const statusRequestTimersRef = useRef<Record<string, number>>({});

  const isOnline = useOnlineStatus();
  const { toasts, addToast, removeToast } = useBoardToasts();


  useTaskBoardTimerCleanup({
    remoteEditorTimersRef,
    remoteWorkTimersRef,
    statusRequestTimersRef,
  });

  const setTaskList = useCallback((nextTasks: Task[]) => {
    setTasks(nextTasks);
  }, []);

  const setHistoryState = useCallback((nextHistory: HistoryState) => {
    setHistory(nextHistory);
  }, []);

  const rememberAssignees = useCallback((people: readonly string[]) => {
    setAssignees((current) => mergePeople(current, [...people]));
  }, []);

  const recordHistory = useCallback(
    (entry: HistoryEntry) => {
      setHistoryState(pushHistory(latestRef.current.history, entry));
    },
    [latestRef, setHistoryState],
  );

  const { openCreateTask, openEditTask, closeModal } = useTaskModalActions({
    latestRef,
    editingBaseTaskRef,
    setModalMode,
    setEditingTaskId,
    setActiveDraft,
    setConflict,
    addToast,
  });

  const saveActiveDraft = useTaskSaveActions({
    latestRef,
    editingBaseTaskRef,
    setTaskList,
    setActiveDraft,
    setConflict,
    rememberAssignees,
    recordHistory,
    addToast,
    closeModal,
  });

  const clearFilters = useCallback(() => {
    setFilters({ assignee: 'all', priority: 'all', search: '' });
  }, []);

  const { cancelPendingStatusRequest, moveTask, queueStatusRequest } = useStatusSyncActions({
    latestRef,
    statusRequestTimersRef,
    setPendingStatusUpdates,
    setTaskList,
    setHistoryState,
    recordHistory,
    addToast,
  });

  const { undo, redo } = useBoardHistoryActions({
    latestRef,
    cancelPendingStatusRequest,
    queueStatusRequest,
    setTaskList,
    setHistoryState,
    setPendingStatusUpdates,
    addToast,
  });

  useHistoryShortcuts(undo, redo);

  const { simulateExternalChange } = useRemoteCollaborationActions({
    latestRef,
    editingBaseTaskRef,
    remoteEditorTimersRef,
    remoteWorkTimersRef,
    setRemoteEditors,
    setConflict,
    setTaskList,
    rememberAssignees,
    addToast,
  });

  useExternalChangeScheduler(externalChangeTimerRef, simulateExternalChange);

  const { keepLocalConflict, takeRemoteConflict, mergeConflict } = useConflictActions({
    conflict,
    latestRef,
    setConflict,
    setTaskList,
    rememberAssignees,
    recordHistory,
    addToast,
    closeModal,
  });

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
      filters,
      setFilters,
      clearFilters,
      pendingStatusUpdates,
      remoteEditors,
      toasts,
      removeToast,
      modalMode,
      selectedTaskId,
      activeTask,
      activeDraft,
      setActiveDraft,
      setSelectedTaskId,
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
      activeDraft,
      activeTask,
      assignees,
      clearFilters,
      closeModal,
      conflict,
      filters,
      isOnline,
      keepLocalConflict,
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
      selectedTaskId,
      takeRemoteConflict,
      tasks,
      toasts,
      undo,
    ],
  );
}
