import { normalizePersonName } from '../task-normalization/taskPeople';
import { normalizeTags } from '../task-normalization/taskTags';
import type { Task, TaskDraft } from './taskTypes';

export function replaceTask(tasks: Task[], task: Task): Task[] {
  return tasks.map((item) => (item.id === task.id ? task : item));
}

export function createTaskFromDraft(draft: TaskDraft, createdAt = new Date().toISOString()): Task {
  return {
    id: `task-${crypto.randomUUID()}`,
    title: draft.title.trim(),
    description: draft.description.trim(),
    status: draft.status,
    priority: draft.priority,
    assignee: normalizePersonName(draft.assignee),
    tags: normalizeTags(draft.tags),
    createdAt,
    updatedAt: createdAt,
    version: 1,
  };
}

export function updateTaskFromDraft(task: Task, draft: TaskDraft, updatedAt = new Date().toISOString()): Task {
  return {
    ...task,
    title: draft.title.trim(),
    description: draft.description.trim(),
    status: draft.status,
    priority: draft.priority,
    assignee: normalizePersonName(draft.assignee),
    tags: normalizeTags(draft.tags),
    updatedAt,
    version: task.version + 1,
  };
}
