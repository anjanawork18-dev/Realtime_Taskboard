import { BoardHeader } from '@/features/task-board/components/board/BoardHeader';
import { BoardToolbar } from '@/features/task-board/components/board/BoardToolbar';
import { BoardView } from '@/features/task-board/components/board/BoardView';
import { BoardOverlays } from '@/features/task-board/components/feedback/BoardOverlays';

export function TaskBoardPage() {
  return (
    <div className="flex min-h-screen min-w-0 flex-col bg-board-bg text-board-text">
      <BoardHeader />
      <BoardToolbar />
      <BoardView />
      <BoardOverlays />
    </div>
  );
}
