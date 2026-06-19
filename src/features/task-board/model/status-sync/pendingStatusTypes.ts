import type { TaskStatus } from '../../domain';

export interface PendingStatusUpdate {
  requestId: string;
  taskId: string;
  from: TaskStatus;
  to: TaskStatus;
  startedAt: string;
}
