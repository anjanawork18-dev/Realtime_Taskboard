export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type Priority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assignee: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface TaskDraft {
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assignee: string;
  tags: string[];
}

export interface Filters {
  assignee: string;
  priority: Priority | 'all';
  search: string;
}

export interface HistoryPatch {
  taskId: string;
  before: Task | null;
  after: Task | null;
}

export interface HistoryEntry {
  id: string;
  label: string;
  patches: HistoryPatch[];
  timestamp: string;
}

export interface HistoryState {
  past: HistoryEntry[];
  future: HistoryEntry[];
}

export interface ExternalChange {
  task: Task;
  user: string;
  summary: string;
}

export interface CollaboratorPresence {
  user: string;
  expiresAt?: number;
}
