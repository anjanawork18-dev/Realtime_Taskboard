import { BoardHeader } from './BoardHeader';
import { BoardOverlays } from './BoardOverlays';
import { BoardToolbar } from './BoardToolbar';
import { BoardView } from './BoardView';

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
