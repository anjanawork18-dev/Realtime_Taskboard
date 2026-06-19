import { Database, FilterX, Redo2, Search, Undo2 } from 'lucide-react';
import { useTaskBoardContext } from '../context/TaskBoardContext';
import { PERFORMANCE_TASK_COUNT, REVIEW_TASK_COUNT } from '../data/mockTasks';
import { cn } from '../../../shared/lib/cn';
import { fieldControl, fieldShell, iconButton, textButton } from '../../../shared/lib/uiClasses';
import { PRIORITY_META } from '../state/taskLogic';

export function BoardToolbar() {
  const board = useTaskBoardContext();

  return (
    <section
      className="border-b border-board-border bg-board-raised/70 px-5 py-3 max-md:px-3"
      aria-label="Board controls"
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-[min(520px,100%)] flex-1 flex-wrap items-center gap-2.5">
          <label className={cn(fieldShell, 'min-w-[min(360px,100%)] flex-1 gap-2.5 bg-board-panel px-3')}>
            <Search size={18} aria-hidden="true" />
            <input
              className={fieldControl}
              value={board.filters.search}
              onChange={(event) => board.setFilters((current) => ({ ...current, search: event.target.value }))}
              placeholder="Search title, description, or tags"
              type="search"
            />
          </label>

          <label className={cn(fieldShell, 'gap-2 bg-board-panel px-2.5 max-md:w-full')}>
            <span className="text-xs font-extrabold text-board-muted">Person</span>
            <select
              className={cn(fieldControl, 'min-w-[132px]')}
              value={board.filters.assignee}
              onChange={(event) => board.setFilters((current) => ({ ...current, assignee: event.target.value }))}
            >
              <option value="all">All people</option>
              {board.assignees.map((assignee) => (
                <option key={assignee} value={assignee}>
                  {assignee}
                </option>
              ))}
            </select>
          </label>

          <label className={cn(fieldShell, 'gap-2 bg-board-panel px-2.5 max-md:w-full')}>
            <span className="text-xs font-extrabold text-board-muted">Priority</span>
            <select
              className={cn(fieldControl, 'min-w-[128px]')}
              value={board.filters.priority}
              onChange={(event) =>
                board.setFilters((current) => ({
                  ...current,
                  priority: event.target.value as typeof current.priority,
                }))
              }
            >
              <option value="all">All priorities</option>
              {PRIORITY_META.map((priority) => (
                <option key={priority.id} value={priority.id}>
                  {priority.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-2 max-md:ml-0 max-md:w-full max-md:justify-start">
          <button
            className={iconButton}
            type="button"
            title="Clear filters"
            aria-label="Clear filters"
            disabled={!board.activeFilterCount}
            onClick={board.clearFilters}
          >
            <FilterX size={18} aria-hidden="true" />
          </button>

          <button
            className={textButton}
            type="button"
            title={
              board.isPerformanceDataset
                ? 'Load the 30-task review dataset'
                : 'Load the 1200-task performance dataset'
            }
            onClick={() =>
              board.loadTaskDataset(board.isPerformanceDataset ? REVIEW_TASK_COUNT : PERFORMANCE_TASK_COUNT)
            }
          >
            <Database size={16} aria-hidden="true" />
            {board.isPerformanceDataset ? '30 tasks' : '1200 tasks'}
          </button>

          <div
            className="flex items-center gap-1.5 rounded-lg border border-board-border bg-board-panel p-1"
            aria-label="History controls"
          >
            <button
              className={iconButton}
              type="button"
              disabled={!board.nextUndoLabel}
              title={board.nextUndoLabel ? `Undo: ${board.nextUndoLabel}` : 'Nothing to undo'}
              aria-label={board.nextUndoLabel ? `Undo ${board.nextUndoLabel}` : 'Nothing to undo'}
              aria-keyshortcuts="Control+Z Meta+Z"
              onClick={board.undo}
            >
              <Undo2 size={16} aria-hidden="true" />
            </button>
            <button
              className={iconButton}
              type="button"
              disabled={!board.nextRedoLabel}
              title={board.nextRedoLabel ? `Redo: ${board.nextRedoLabel}` : 'Nothing to redo'}
              aria-label={board.nextRedoLabel ? `Redo ${board.nextRedoLabel}` : 'Nothing to redo'}
              aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
              onClick={board.redo}
            >
              <Redo2 size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="hidden max-w-[240px] truncate text-xs text-board-muted xl:block">
            Undo: {board.nextUndoLabel ?? 'Nothing'} / Redo: {board.nextRedoLabel ?? 'Nothing'}
          </div>
        </div>
      </div>
    </section>
  );
}
