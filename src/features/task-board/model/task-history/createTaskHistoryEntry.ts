import type { HistoryEntry, Task } from '../../domain';

export function createHistoryEntry(label: string, before: Task | null, after: Task | null): HistoryEntry {
  const taskId = (after ?? before)?.id;

  if (!taskId) {
    throw new Error('Cannot create history entry without a task ID');
  }

  return {
    id: `history-${crypto.randomUUID()}`,
    label,
    patches: [{ taskId, before, after }],
    timestamp: new Date().toISOString(),
  };
}

type StatusMoveEntry = HistoryEntry & {
  patches: [{ taskId: string; before: Task; after: Task }];
};

export function isStatusMoveEntry(entry: HistoryEntry): entry is StatusMoveEntry {
  const [patch] = entry.patches;

  return Boolean(
    entry.patches.length === 1 &&
      patch?.before &&
      patch.after &&
      patch.before.status !== patch.after.status,
  );
}
