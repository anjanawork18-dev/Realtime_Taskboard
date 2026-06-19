import type { Priority, TaskStatus } from '../tasks/taskTypes';

export const STATUS_META: Array<{ id: TaskStatus; label: string }> = [
  { id: 'todo', label: 'Todo' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'done', label: 'Done' },
];

export const PRIORITY_META: Array<{ id: Priority; label: string }> = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
];

export const PRIORITY_SORT_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
export const TASK_STATUS_IDS: TaskStatus[] = STATUS_META.map((status) => status.id);
export const PRIORITY_IDS: Priority[] = PRIORITY_META.map((priority) => priority.id);

export const statusLabel = (status: TaskStatus) =>
  STATUS_META.find((item) => item.id === status)?.label ?? status;

export const priorityLabel = (priority: Priority) =>
  PRIORITY_META.find((item) => item.id === priority)?.label ?? priority;
