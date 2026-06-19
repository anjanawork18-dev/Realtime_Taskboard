import { TaskModal } from '@/features/task-board/components/task/TaskModal';
import { useTaskBoardContext } from '@/features/task-board/context/TaskBoardContext';
import { ConflictModal } from './ConflictModal';
import { ToastStack } from './ToastStack';

export function BoardOverlays() {
  const board = useTaskBoardContext();

  return (
    <>
      {board.modalMode ? (
        <TaskModal
          mode={board.modalMode}
          task={board.activeTask}
          draft={board.activeDraft}
          assignees={board.assignees}
          onDraftChange={board.setActiveDraft}
          onClose={board.closeModal}
          onSave={board.saveActiveDraft}
        />
      ) : null}

      {board.conflict ? (
        <ConflictModal
          conflict={board.conflict}
          onKeepLocal={board.keepLocalConflict}
          onTakeRemote={board.takeRemoteConflict}
          onMerge={board.mergeConflict}
        />
      ) : null}

      <ToastStack toasts={board.toasts} onDismiss={board.removeToast} />
    </>
  );
}
