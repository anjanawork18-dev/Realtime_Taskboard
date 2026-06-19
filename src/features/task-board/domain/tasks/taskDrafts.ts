import { normalizePersonName } from '../task-normalization/taskPeople';
import { normalizeTags } from '../task-normalization/taskTags';
import type { Task, TaskDraft } from './taskTypes';

export function taskToDraft(task: Task): TaskDraft {
  return {
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    assignee: task.assignee,
    tags: [...task.tags],
  };
}

export function draftMatchesTask(draft: TaskDraft, task: Task): boolean {
  const draftTags = normalizeTags(draft.tags);
  const taskTags = normalizeTags(task.tags);

  return (
    draft.title.trim() === task.title.trim() &&
    draft.description.trim() === task.description.trim() &&
    draft.status === task.status &&
    draft.priority === task.priority &&
    draft.assignee.trim() === task.assignee.trim() &&
    draftTags.length === taskTags.length &&
    draftTags.every((tag, index) => tag === taskTags[index])
  );
}

export function mergeTaskDraftWithRemote(localDraft: TaskDraft, remoteTask: Task): Task {
  return {
    ...remoteTask,
    title: localDraft.title.trim() || remoteTask.title,
    description: mergeDescriptions(localDraft.description, remoteTask.description),
    priority: localDraft.priority,
    assignee: normalizePersonName(localDraft.assignee) || remoteTask.assignee,
    tags: Array.from(new Set([...remoteTask.tags, ...normalizeTags(localDraft.tags)])),
    updatedAt: new Date().toISOString(),
    version: remoteTask.version + 1,
  };
}

export function mergeDescriptions(localDescription: string, remoteDescription: string): string {
  const local = localDescription.trim();
  const remote = remoteDescription.trim();

  if (!local) {
    return remote;
  }

  if (!remote || local === remote) {
    return local;
  }

  const mergedLines = new Set<string>();
  for (const line of [...remote.split('\n'), ...local.split('\n')]) {
    const trimmed = line.trim();
    if (trimmed) {
      mergedLines.add(trimmed);
    }
  }

  return Array.from(mergedLines).join('\n');
}
