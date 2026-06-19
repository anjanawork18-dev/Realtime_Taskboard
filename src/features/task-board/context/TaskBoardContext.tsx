import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { filterTasks, groupFilteredTasks, type Task, type TaskStatus } from '@/features/task-board/domain';
import { useTaskBoard } from '@/features/task-board/model';

type TaskBoardState = ReturnType<typeof useTaskBoard>;

interface TaskBoardContextValue extends TaskBoardState {
  activeFilterCount: number;
  assignees: string[];
  filteredTasks: Task[];
  groupedTasks: Record<TaskStatus, Task[]>;
}

const TaskBoardContext = createContext<TaskBoardContextValue | null>(null);

export function TaskBoardProvider({ children }: { children: ReactNode }) {
  const board = useTaskBoard();

  const assignees = board.assignees;

  const filteredTasks = useMemo(
    () => filterTasks(board.tasks, board.filters, board.remoteEditors),
    [board.filters, board.remoteEditors, board.tasks],
  );

  // Filtering, sorting, and grouping are memoized because this can run against 1000+ tasks.
  const groupedTasks = useMemo(() => groupFilteredTasks(filteredTasks), [filteredTasks]);

  const activeFilterCount = useMemo(() => {
    return [
      board.filters.assignee !== 'all',
      board.filters.priority !== 'all',
      Boolean(board.filters.search.trim()),
    ].filter(Boolean).length;
  }, [board.filters]);

  const value = useMemo<TaskBoardContextValue>(
    () => ({
      ...board,
      activeFilterCount,
      assignees,
      filteredTasks,
      groupedTasks,
    }),
    [activeFilterCount, assignees, board, filteredTasks, groupedTasks],
  );

  return <TaskBoardContext.Provider value={value}>{children}</TaskBoardContext.Provider>;
}

export function useTaskBoardContext() {
  const value = useContext(TaskBoardContext);

  if (!value) {
    throw new Error('useTaskBoardContext must be used inside TaskBoardProvider');
  }

  return value;
}
