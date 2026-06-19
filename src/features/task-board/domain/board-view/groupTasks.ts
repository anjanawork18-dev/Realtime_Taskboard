import { PRIORITY_SORT_ORDER, STATUS_META } from '../task-metadata/taskMetadata';
import type { Task, TaskStatus } from '../tasks/taskTypes';

export function groupTasksByStatus(tasks: Task[]): Record<TaskStatus, Task[]> {
  return STATUS_META.reduce(
    (groups, status) => {
      groups[status.id] = [];
      return groups;
    },
    {} as Record<TaskStatus, Task[]>,
  );
}

export function groupFilteredTasks(tasks: Task[]): Record<TaskStatus, Task[]> {
  const groups = groupTasksByStatus(tasks);

  for (const task of tasks) {
    groups[task.status].push(task);
  }

  for (const status of STATUS_META) {
    groups[status.id].sort((a, b) => {
      if (a.priority !== b.priority) {
        return PRIORITY_SORT_ORDER[a.priority] - PRIORITY_SORT_ORDER[b.priority];
      }

      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });
  }

  return groups;
}
