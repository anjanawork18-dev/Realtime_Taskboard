import { describe, expect, it } from 'vitest';
import {
  applyHistoryEntry,
  draftMatchesTask,
  filterTasks,
  getAssigneeOptions,
  groupFilteredTasks,
  mergeTaskDraftWithRemote,
  normalizeTags,
  type Filters,
  type HistoryEntry,
  type Task,
  type TaskDraft,
} from '../index';

const baseTask: Task = {
  id: 'task-1',
  title: 'Fix payment gateway bug',
  description: 'Users cannot complete checkout',
  status: 'todo',
  priority: 'high',
  assignee: 'Aarav Sharma',
  tags: ['backend', 'urgent'],
  createdAt: '2024-11-21T09:15:00Z',
  updatedAt: '2024-11-21T09:15:00Z',
  version: 1,
};

describe('filterTasks', () => {
  it('matches assignee, priority, and text search together', () => {
    const filters: Filters = {
      assignee: 'Aarav Sharma',
      priority: 'high',
      search: 'checkout',
    };

    const tasks: Task[] = [
      baseTask,
      { ...baseTask, id: 'task-2', assignee: 'Ananya Iyer' },
      { ...baseTask, id: 'task-3', title: 'Write release notes', description: 'Docs' },
    ];

    expect(filterTasks(tasks, filters)).toEqual([baseTask]);
  });

  it('searches tags as well as title and description', () => {
    const filters: Filters = {
      assignee: 'all',
      priority: 'all',
      search: 'urgent',
    };

    expect(filterTasks([baseTask], filters)).toEqual([baseTask]);
  });

  it('matches tasks currently edited by an external collaborator', () => {
    const filters: Filters = {
      assignee: 'Maya Patel',
      priority: 'all',
      search: '',
    };
    const editedTask: Task = { ...baseTask, id: 'task-2', assignee: 'Ananya Iyer' };

    expect(
      filterTasks(
        [baseTask, editedTask],
        filters,
        {
          [editedTask.id]: {
            user: 'Maya Patel',
            expiresAt: 2_000,
          },
        },
        1_000,
      ),
    ).toEqual([editedTask]);
  });
});

describe('getAssigneeOptions', () => {
  it('includes active external collaborators and omits expired collaborators', () => {
    const options = getAssigneeOptions(
      [baseTask],
      [],
      {
        [baseTask.id]: {
          user: 'Maya Patel',
          expiresAt: 2_000,
        },
        'task-expired': {
          user: 'Karan Malhotra',
          expiresAt: 500,
        },
      },
      1_000,
    );

    expect(options).toEqual(['Aarav Sharma', 'Maya Patel']);
  });

  it('keeps retained people even when no task is currently assigned to them', () => {
    const options = getAssigneeOptions([baseTask], ['Maya Patel', ' Aarav Sharma ', 'maya patel']);

    expect(options).toEqual(['Aarav Sharma', 'Maya Patel']);
  });
});

describe('normalizeTags', () => {
  it('normalizes comma-separated tags and removes duplicates', () => {
    expect(normalizeTags(' #API, urgent, api,  Frontend ')).toEqual(['api', 'urgent', 'frontend']);
  });
});

describe('draftMatchesTask', () => {
  it('matches equivalent trimmed values and normalized tags', () => {
    const draft: TaskDraft = {
      title: ' Fix payment gateway bug ',
      description: ' Users cannot complete checkout ',
      status: 'todo',
      priority: 'high',
      assignee: ' Aarav Sharma ',
      tags: ['#backend', 'urgent'],
    };

    expect(draftMatchesTask(draft, baseTask)).toBe(true);
  });

  it('detects local draft edits', () => {
    expect(
      draftMatchesTask(
        {
          title: baseTask.title,
          description: `${baseTask.description}\nExtra local note`,
          status: baseTask.status,
          priority: baseTask.priority,
          assignee: baseTask.assignee,
          tags: baseTask.tags,
        },
        baseTask,
      ),
    ).toBe(false);
  });
});

describe('groupFilteredTasks', () => {
  it('groups tasks by status and sorts by priority before recency', () => {
    const lowOlder: Task = {
      ...baseTask,
      id: 'task-low-older',
      priority: 'low',
      updatedAt: '2024-11-20T09:15:00Z',
    };
    const lowNewer: Task = {
      ...baseTask,
      id: 'task-low-newer',
      priority: 'low',
      updatedAt: '2024-11-23T09:15:00Z',
    };
    const medium: Task = {
      ...baseTask,
      id: 'task-medium',
      priority: 'medium',
      updatedAt: '2024-11-19T09:15:00Z',
    };

    const grouped = groupFilteredTasks([lowOlder, lowNewer, medium, baseTask]);

    expect(grouped.todo.map((task) => task.id)).toEqual([
      'task-1',
      'task-medium',
      'task-low-newer',
      'task-low-older',
    ]);
  });
});

describe('applyHistoryEntry', () => {
  it('undoes and redoes task updates', () => {
    const updated: Task = {
      ...baseTask,
      status: 'done',
      updatedAt: '2024-11-22T09:15:00Z',
      version: 2,
    };
    const entry: HistoryEntry = {
      id: 'history-1',
      label: 'Move task',
      patches: [{ taskId: baseTask.id, before: baseTask, after: updated }],
      timestamp: '2024-11-22T09:15:00Z',
    };

    expect(applyHistoryEntry([updated], entry, 'undo')).toEqual([baseTask]);
    expect(applyHistoryEntry([baseTask], entry, 'redo')).toEqual([updated]);
  });

  it('removes a task when undoing a creation', () => {
    const entry: HistoryEntry = {
      id: 'history-2',
      label: 'Create task',
      patches: [{ taskId: baseTask.id, before: null, after: baseTask }],
      timestamp: '2024-11-22T09:15:00Z',
    };

    expect(applyHistoryEntry([baseTask], entry, 'undo')).toEqual([]);
    expect(applyHistoryEntry([], entry, 'redo')).toEqual([baseTask]);
  });
});

describe('mergeTaskDraftWithRemote', () => {
  it('keeps local edits while preserving remote tags and description lines', () => {
    const localDraft: TaskDraft = {
      title: 'Fix payment gateway bug thoroughly',
      description: 'Users cannot complete checkout\nVerify cards and wallets',
      status: 'todo',
      priority: 'medium',
      assignee: 'Priya Nair',
      tags: ['payments', 'urgent'],
    };
    const remoteTask: Task = {
      ...baseTask,
      description: 'Users cannot complete checkout\nRemote note',
      tags: ['backend', 'api'],
      version: 3,
    };

    const merged = mergeTaskDraftWithRemote(localDraft, remoteTask);

    expect(merged.title).toBe('Fix payment gateway bug thoroughly');
    expect(merged.description).toContain('Remote note');
    expect(merged.description).toContain('Verify cards and wallets');
    expect(merged.tags).toEqual(['backend', 'api', 'payments', 'urgent']);
    expect(merged.version).toBe(4);
  });
});
