import { useTaskBoardContext } from '../context/TaskBoardContext';
import { ConflictModal } from './ConflictModal';
import { TaskModal } from './TaskModal';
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
