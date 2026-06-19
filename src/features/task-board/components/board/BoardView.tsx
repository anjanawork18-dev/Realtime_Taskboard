import { BoardColumn } from '@/features/task-board/components/board/BoardColumn';
import { useTaskBoardContext } from '@/features/task-board/context/TaskBoardContext';
import { STATUS_META } from '@/features/task-board/domain';

export function BoardView() {
  const board = useTaskBoardContext();

  return (
    <main className="grid min-h-0 flex-1 grid-cols-3 gap-3.5 px-5 py-4 max-lg:grid-cols-1 max-md:px-3">
      {STATUS_META.map((status) => (
        <BoardColumn
          key={status.id}
          status={status.id}
          tasks={board.groupedTasks[status.id]}
          selectedTaskId={board.selectedTaskId}
          pendingStatusUpdates={board.pendingStatusUpdates}
          remoteEditors={board.remoteEditors}
          onDropTask={board.moveTask}
          onEditTask={board.openEditTask}
          onSelectTask={board.setSelectedTaskId}
        />
      ))}
    </main>
  );
}
