import { mergePeople } from '../task-normalization/taskPeople';
import type { CollaboratorPresence, Filters, Task } from '../tasks/taskTypes';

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

function isActiveCollaborator(collaborator: CollaboratorPresence, now: number): boolean {
  return collaborator.expiresAt === undefined || collaborator.expiresAt > now;
}
