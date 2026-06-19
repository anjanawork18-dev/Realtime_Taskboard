import { useEffect, useRef, type MutableRefObject } from 'react';
import type { HistoryState, Task, TaskDraft } from '../../domain';
import type { RemoteEditor } from '../remote-collaboration/remoteEditorTypes';
import type { PendingStatusUpdate } from '../status-sync/pendingStatusTypes';
import type { ModalMode } from '../task-editing/taskModalTypes';

export interface LatestSnapshot {
  tasks: Task[];
  history: HistoryState;
  pending: Record<string, PendingStatusUpdate>;
  editingTaskId: string | null;
  activeDraft: TaskDraft;
  modalMode: ModalMode;
  remoteEditors: Record<string, RemoteEditor>;
  assignees: string[];
}

export type LatestSnapshotRef = MutableRefObject<LatestSnapshot>;

export function useLatestBoardSnapshot(snapshot: LatestSnapshot): LatestSnapshotRef {
  const latestRef = useRef<LatestSnapshot>(snapshot);

  useEffect(() => {
    latestRef.current = snapshot;
  });

  return latestRef;
}
