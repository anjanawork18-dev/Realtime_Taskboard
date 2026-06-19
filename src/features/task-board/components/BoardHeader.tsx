import { KanbanSquare, Moon, Plus, Sun, Wifi, WifiOff } from 'lucide-react';
import { useTaskBoardContext } from '../context/TaskBoardContext';
import { useTheme } from '../../../shared/hooks/useTheme';
import { cn } from '../../../shared/lib/cn';
import { iconButton, primaryButton } from '../../../shared/lib/uiClasses';

export function BoardHeader() {
  const board = useTaskBoardContext();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-board-border bg-board-panel/95 px-5 py-3.5 max-md:flex-col max-md:items-start">
      <div className="flex min-w-0 items-center gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-board-accentSoft text-board-accent">
          <KanbanSquare size={24} aria-hidden="true" />
        </span>
        <div>
          <h1 className="m-0 text-xl font-extrabold leading-tight">Collaborative Task Board</h1>
          <p className="mt-1 text-sm text-board-muted">{board.filteredTasks.length.toLocaleString()} visible tasks</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 max-md:w-full max-md:justify-between">
        <span
          className={cn(
            'inline-flex min-h-9 items-center gap-2 rounded-full border border-board-border bg-board-raised px-3 text-xs font-bold',
            board.isOnline ? 'text-board-success' : 'text-board-danger',
          )}
        >
          {board.isOnline ? <Wifi size={16} aria-hidden="true" /> : <WifiOff size={16} aria-hidden="true" />}
          {board.isOnline ? 'Online' : 'Offline'}
        </span>

        <button
          className={iconButton}
          type="button"
          title={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
          aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
          onClick={toggleTheme}
        >
          {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>

        <button className={primaryButton} type="button" onClick={board.openCreateTask}>
          <Plus size={18} aria-hidden="true" />
          New task
        </button>
      </div>
    </header>
  );
}
