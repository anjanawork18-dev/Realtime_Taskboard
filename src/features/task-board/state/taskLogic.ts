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

const PRIORITY_SORT_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const TASK_STATUS_IDS: TaskStatus[] = STATUS_META.map((status) => status.id);
const PRIORITY_IDS: Priority[] = PRIORITY_META.map((priority) => priority.id);
const EXTERNAL_TAGS = ['urgent', 'frontend', 'backend', 'design', 'qa', 'api', 'release'];

export const statusLabel = (status: TaskStatus) =>
  STATUS_META.find((item) => item.id === status)?.label ?? status;

export const priorityLabel = (priority: Priority) =>
  PRIORITY_META.find((item) => item.id === priority)?.label ?? priority;

export function normalizeTags(value: string | string[]): string[] {
  const tags = Array.isArray(value) ? value : value.split(',');

  return Array.from(
    new Set(
      tags
        .map((tag) => tag.trim().replace(/^#/, '').toLowerCase())
        .filter(Boolean),
    ),
  );
}

export function normalizePersonName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function mergePeople(currentPeople: readonly string[], newPeople: readonly string[]): string[] {
  const peopleByKey = new Map<string, string>();

  for (const value of [...currentPeople, ...newPeople]) {
    const person = normalizePersonName(value);
    if (!person) {
      continue;
    }

    const key = person.toLocaleLowerCase();
    if (!peopleByKey.has(key)) {
      peopleByKey.set(key, person);
    }
  }

  return Array.from(peopleByKey.values()).sort((a, b) => a.localeCompare(b));
}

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

export function getAssigneeOptions(
  tasks: Task[],
  retainedAssignees: readonly string[] = [],
  collaboratorPresenceByTask: Record<string, CollaboratorPresence | undefined> = {},
  now = Date.now(),
): string[] {
  const people = tasks.map((task) => task.assignee);

  for (const collaborator of Object.values(collaboratorPresenceByTask)) {
    if (collaborator && isActiveCollaborator(collaborator, now)) {
      people.push(collaborator.user);
    }
  }

  return mergePeople(retainedAssignees, people);
}

export function matchesTask(
  task: Task,
  filters: Filters,
  collaboratorPresence?: CollaboratorPresence,
  now = Date.now(),
): boolean {
  const assigneeMatches =
    filters.assignee === 'all' ||
    task.assignee === filters.assignee ||
    (collaboratorPresence &&
      isActiveCollaborator(collaboratorPresence, now) &&
      collaboratorPresence.user === filters.assignee);

  if (!assigneeMatches) {
    return false;
  }

  if (filters.priority !== 'all' && task.priority !== filters.priority) {
    return false;
  }

  const search = filters.search.trim().toLowerCase();
  if (!search) {
    return true;
  }

  return (
    task.title.toLowerCase().includes(search) ||
    task.description.toLowerCase().includes(search) ||
    task.tags.some((tag) => tag.toLowerCase().includes(search))
  );
}

export function filterTasks(
  tasks: Task[],
  filters: Filters,
  collaboratorPresenceByTask: Record<string, CollaboratorPresence | undefined> = {},
  now = Date.now(),
): Task[] {
  return tasks.filter((task) => matchesTask(task, filters, collaboratorPresenceByTask[task.id], now));
}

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

export function replaceTask(tasks: Task[], task: Task): Task[] {
  return tasks.map((item) => (item.id === task.id ? task : item));
}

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

function isActiveCollaborator(collaborator: CollaboratorPresence, now: number): boolean {
  return collaborator.expiresAt === undefined || collaborator.expiresAt > now;
}
