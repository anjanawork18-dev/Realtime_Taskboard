import { memo } from 'react';
import { CalendarDays, Edit3, Loader2, Tag, UserRound, UsersRound } from 'lucide-react';
import { priorityLabel, type Task } from '@/features/task-board/domain';
import type { PendingStatusUpdate, RemoteEditor } from '@/features/task-board/model';
import { cn } from '@/shared/lib/cn';
import { cardIconButton } from '@/shared/lib/uiClasses';

interface TaskCardProps {
  task: Task;
  isSelected?: boolean;
  pending?: PendingStatusUpdate;
  remoteEditor?: RemoteEditor;
  onSelect: (taskId: string) => void;
  onEdit: (taskId: string) => void;
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function TaskCardComponent({
  task,
  isSelected = false,
  pending,
  remoteEditor,
  onSelect,
  onEdit,
}: TaskCardProps) {
  const hasRemotePresence = Boolean(remoteEditor && remoteEditor.expiresAt > Date.now());
  const priorityBorder = {
    low: 'border-l-board-success',
    medium: 'border-l-board-warning',
    high: 'border-l-board-danger',
  }[task.priority];

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col rounded-lg border border-l-4 border-board-border bg-board-panel p-3 shadow-[0_4px_14px_rgb(32_33_36/0.06)] transition hover:-translate-y-px hover:border-board-accent hover:ring-1 hover:ring-board-accent hover:shadow-board dark:hover:shadow-board-dark',
        priorityBorder,
        isSelected &&
          'border-board-accent bg-board-accentSoft text-board-text shadow-[0_18px_42px_rgb(15_118_110/0.24)] ring-[3px] ring-board-accent ring-offset-4 ring-offset-board-raised dark:shadow-[0_20px_52px_rgb(20_184_166/0.2)]',
        pending && 'cursor-wait border-dashed opacity-85',
        hasRemotePresence && 'border-board-warning/60',
      )}
      aria-selected={isSelected}
      draggable={!pending}
      role="button"
      tabIndex={0}
      onClick={() => onSelect(task.id)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(task.id);
        }
      }}
      onDragStart={(event) => {
        if (pending) {
          event.preventDefault();
          return;
        }

        event.dataTransfer.setData('text/task-id', task.id);
        event.dataTransfer.effectAllowed = 'move';
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-board-border bg-board-raised px-2 py-1 text-[0.7rem] font-bold uppercase tracking-wide text-board-muted">
            {priorityLabel(task.priority)}
          </span>
          {pending ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-board-border bg-board-raised px-2 py-1 text-[0.7rem] font-bold text-board-muted">
              <Loader2 className="animate-spin" size={13} aria-hidden="true" />
              Syncing
            </span>
          ) : null}
          {hasRemotePresence ? (
            <span className="inline-flex max-w-[130px] items-center gap-1 truncate rounded-full border border-board-warning/50 bg-board-warning/15 px-2 py-1 text-[0.7rem] font-extrabold text-board-warning">
              <UsersRound size={12} aria-hidden="true" />
              {remoteEditor?.user}
            </span>
          ) : null}
        </div>
        <button
          className={cardIconButton}
          type="button"
          title={hasRemotePresence ? `${remoteEditor?.user} is also editing` : 'Edit task'}
          aria-label={
            hasRemotePresence ? `Edit ${task.title}; ${remoteEditor?.user} is also editing` : `Edit ${task.title}`
          }
          onClick={(event) => {
            event.stopPropagation();
            onSelect(task.id);
            onEdit(task.id);
          }}
        >
          <Edit3 size={15} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2 min-w-0">
        <h3 className="m-0 truncate text-[0.95rem] font-extrabold leading-snug">{task.title}</h3>
        <p className="mt-1 line-clamp-2 text-[0.82rem] leading-snug text-board-muted">{task.description}</p>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.74rem] text-board-muted">
        <span className="inline-flex min-w-0 items-center gap-1 truncate" title="Assignee">
          <UserRound size={13} aria-hidden="true" />
          {task.assignee}
        </span>
        <span className="inline-flex min-w-0 items-center gap-1" title="Created">
          <CalendarDays size={13} aria-hidden="true" />
          {dateFormatter.format(new Date(task.createdAt))}
        </span>
      </div>

      <div className="mt-auto flex min-w-0 gap-1.5 overflow-hidden pt-2" aria-label="Tags">
        {task.tags.slice(0, 3).map((tag) => (
          <span
            className="inline-flex max-w-[105px] items-center gap-1 truncate rounded-full bg-board-raised px-2 py-1 text-[0.7rem] font-bold text-board-muted"
            key={tag}
          >
            <Tag size={12} aria-hidden="true" />
            {tag}
          </span>
        ))}
      </div>
    </article>
  );
}

export const TaskCard = memo(TaskCardComponent, (previous, next) => {
  return (
    previous.task === next.task &&
    previous.isSelected === next.isSelected &&
    previous.pending === next.pending &&
    previous.remoteEditor === next.remoteEditor &&
    previous.onSelect === next.onSelect
  );
});
