import {
  PRIORITY_IDS,
  TASK_STATUS_IDS,
  priorityLabel,
  statusLabel,
} from '../task-metadata/taskMetadata';
import { mergePeople } from '../task-normalization/taskPeople';
import { normalizeTags } from '../task-normalization/taskTags';
import type { ExternalChange, Task } from '../tasks/taskTypes';

const EXTERNAL_TAGS = ['urgent', 'frontend', 'backend', 'design', 'qa', 'api', 'release'];

export function makeExternalChange(
  task: Task,
  user: string,
  assigneeOptions: readonly string[] = [],
): ExternalChange {
  const updatedAt = new Date().toISOString();
  const variant = Math.floor(Math.random() * 5);
  const availableAssignees = mergePeople([task.assignee], assigneeOptions);
  let updatedTask = { ...task, updatedAt, version: task.version + 1 };
  let summary = '';

  if (variant === 0) {
    const nextStatus = pickDifferent(TASK_STATUS_IDS, task.status);
    updatedTask = { ...updatedTask, status: nextStatus };
    summary = `moved "${task.title}" to ${statusLabel(nextStatus)}`;
  } else if (variant === 1) {
    const nextPriority = pickDifferent(PRIORITY_IDS, task.priority);
    updatedTask = { ...updatedTask, priority: nextPriority };
    summary = `changed "${task.title}" priority to ${priorityLabel(nextPriority)}`;
  } else if (variant === 2) {
    const nextAssignee = pickDifferent(availableAssignees, task.assignee);
    updatedTask = { ...updatedTask, assignee: nextAssignee };
    summary = `reassigned "${task.title}" to ${nextAssignee}`;
  } else if (variant === 3) {
    const note = `Remote note from ${user} at ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    updatedTask = { ...updatedTask, description: `${task.description}\n${note}` };
    summary = `edited the description for "${task.title}"`;
  } else {
    const nextTag = pickMissingTag(EXTERNAL_TAGS, task.tags, `update-${task.version + 1}`);
    updatedTask = { ...updatedTask, tags: normalizeTags([...task.tags, nextTag]) };
    summary = `tagged "${task.title}" with #${nextTag}`;
  }

  return {
    task: updatedTask,
    user,
    summary,
  };
}

function pickRandom<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)];
}

function pickDifferent<T>(values: readonly T[], current: T): T {
  const candidates = values.filter((value) => value !== current);
  return candidates.length ? pickRandom(candidates) : current;
}

function pickMissingTag(values: readonly string[], currentTags: string[], fallback: string): string {
  const current = new Set(normalizeTags(currentTags));
  const candidates = values.filter((value) => !current.has(value));

  return candidates.length ? pickRandom(candidates) : fallback;
}
