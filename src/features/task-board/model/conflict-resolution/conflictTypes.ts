import type { Task, TaskDraft } from '../../domain';

export interface ConflictState {
  taskId: string;
  baseTask: Task;
  localDraft: TaskDraft;
  remoteTask: Task;
  user: string;
  summary: string;
  receivedAt: string;
}
