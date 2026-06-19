import { memo } from 'react';
import { Circle, CircleCheck, Clock3 } from 'lucide-react';
import { TaskCard } from '@/features/task-board/components/task/TaskCard';
import { statusLabel, type Task, type TaskStatus } from '@/features/task-board/domain';
import { useVirtualWindow } from '@/features/task-board/hooks/useVirtualWindow';
import type { PendingStatusUpdate, RemoteEditor } from '@/features/task-board/model';
import { cn } from '@/shared/lib/cn';

interface BoardColumnProps {
  status: TaskStatus;
  tasks: Task[];
  selectedTaskId: string | null;
  pendingStatusUpdates: Record<string, PendingStatusUpdate>;
  remoteEditors: Record<string, RemoteEditor>;
  onDropTask: (taskId: string, status: TaskStatus) => void;
  onEditTask: (taskId: string) => void;
  onSelectTask: (taskId: string) => void;
}

const ROW_HEIGHT = 164;
const LIST_VERTICAL_PADDING = 10;

const statusIcon = {
  todo: Circle,
  'in-progress': Clock3,
  done: CircleCheck,
};

function BoardColumnComponent({
  status,
  tasks,
  selectedTaskId,
  pendingStatusUpdates,
  remoteEditors,
  onDropTask,
  onEditTask,
  onSelectTask,
}: BoardColumnProps) {
  const { containerRef, onScroll, totalHeight, visibleItems } = useVirtualWindow(tasks, ROW_HEIGHT);
  const Icon = statusIcon[status];

  return (
    <section
      className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-board-border bg-board-panel/70 shadow-sm"
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
      }}
      onDrop={(event) => {
        event.preventDefault();
        const taskId = event.dataTransfer.getData('text/task-id');
        if (taskId) {
          onDropTask(taskId, status);
        }
      }}
      aria-labelledby={`${status}-heading`}
    >
      <header className="flex items-center justify-between gap-2.5 border-b border-board-border bg-board-panel px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-board-accentSoft text-board-accent',
              status === 'done' && 'bg-board-success/15 text-board-success',
              status === 'in-progress' && 'bg-board-warning/15 text-board-warning',
            )}
          >
            <Icon size={18} aria-hidden="true" />
          </span>
          <h2 id={`${status}-heading`} className="m-0 text-base font-extrabold leading-tight">
            {statusLabel(status)}
          </h2>
        </div>
        <span className="rounded-full border border-board-border bg-board-raised px-2.5 py-1.5 text-xs font-bold text-board-muted">
          {tasks.length}
        </span>
      </header>

      <div
        className="relative min-h-[500px] flex-1 overflow-auto bg-board-raised/40 max-lg:max-h-[62vh] max-lg:min-h-[420px]"
        ref={containerRef}
        onScroll={onScroll}
        style={{ scrollbarGutter: 'stable' }}
      >
        <div
          className="relative min-h-full"
          style={{ height: Math.max(totalHeight + LIST_VERTICAL_PADDING * 2, ROW_HEIGHT) }}
        >
          {visibleItems.map(({ item, top }) => (
            <div
              className="absolute inset-x-2.5"
              key={item.id}
              style={{ height: ROW_HEIGHT - 10, top: top + LIST_VERTICAL_PADDING }}
            >
              <TaskCard
                task={item}
                isSelected={item.id === selectedTaskId}
                pending={pendingStatusUpdates[item.id]}
                remoteEditor={remoteEditors[item.id]}
                onSelect={onSelectTask}
                onEdit={onEditTask}
              />
            </div>
          ))}
          {!tasks.length ? (
            <div className="absolute inset-x-2.5 top-3 grid min-h-[120px] place-items-center rounded-lg border border-dashed border-board-border text-sm font-bold text-board-muted">
              No tasks
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export const BoardColumn = memo(BoardColumnComponent);
