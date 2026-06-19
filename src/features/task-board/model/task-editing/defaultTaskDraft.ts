import type { TaskDraft } from '../../domain';

export const DEFAULT_DRAFT: TaskDraft = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  assignee: '',
  tags: [],
};
