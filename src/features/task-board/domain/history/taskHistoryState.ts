import type { HistoryEntry, HistoryState, Task } from '../tasks/taskTypes';

export function applyHistoryEntry(
  tasks: Task[],
  entry: HistoryEntry,
  direction: 'undo' | 'redo',
): Task[] {
  const targetById = new Map<string, Task | null>();

  for (const patch of entry.patches) {
    targetById.set(patch.taskId, direction === 'undo' ? patch.before : patch.after);
  }

  const nextTasks = tasks
    .map((task) => {
      if (!targetById.has(task.id)) {
        return task;
      }

      return targetById.get(task.id);
    })
    .filter((task): task is Task => task !== null);

  for (const [taskId, target] of targetById) {
    if (target && !nextTasks.some((task) => task.id === taskId)) {
      nextTasks.unshift(target);
    }
  }

  return nextTasks;
}

export function pushHistory(
  history: HistoryState,
  entry: HistoryEntry,
  maxSize = 50,
): HistoryState {
  return {
    past: [...history.past, entry].slice(-maxSize),
    future: [],
  };
}

export function removeHistoryEntry(history: HistoryState, entryId: string): HistoryState {
  return {
    past: history.past.filter((entry) => entry.id !== entryId),
    future: history.future.filter((entry) => entry.id !== entryId),
  };
}
