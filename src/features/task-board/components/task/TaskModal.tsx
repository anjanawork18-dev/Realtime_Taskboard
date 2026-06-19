import { FormEvent } from 'react';
import { Save, X } from 'lucide-react';
import { PRIORITY_META, STATUS_META, normalizeTags, type Task, type TaskDraft } from '@/features/task-board/domain';
import type { ModalMode } from '@/features/task-board/model';
import { cn } from '@/shared/lib/cn';
import {
  iconButton,
  modalActions,
  modalBackdrop,
  modalHeader,
  modalPanel,
  primaryButton,
  textButton,
} from '@/shared/lib/uiClasses';

interface TaskModalProps {
  mode: Exclude<ModalMode, null>;
  task: Task | null;
  draft: TaskDraft;
  assignees: string[];
  onDraftChange: (draft: TaskDraft) => void;
  onClose: () => void;
  onSave: () => void;
}

export function TaskModal({ mode, task, draft, assignees, onDraftChange, onClose, onSave }: TaskModalProps) {
  const canSave = Boolean(draft.title.trim() && draft.description.trim() && draft.assignee.trim());
  const assigneeListId = 'task-assignee-options';
  const inputClasses =
    'w-full min-w-0 rounded-lg border border-board-border bg-board-raised px-3 py-2.5 text-board-text outline-none placeholder:text-board-muted/85';
  const labelClasses = 'flex min-w-0 flex-col gap-2';
  const labelTextClasses = 'text-xs font-extrabold text-board-muted';

  const updateDraft = (patch: Partial<TaskDraft>) => {
    onDraftChange({ ...draft, ...patch });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canSave) {
      onSave();
    }
  };

  return (
    <div className={modalBackdrop} role="presentation">
      <div className={modalPanel} role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
        <form onSubmit={handleSubmit}>
          <header className={modalHeader}>
            <div>
              <span className="text-xs font-black uppercase text-board-muted">
                {mode === 'create' ? 'New Task' : `v${task?.version ?? 1}`}
              </span>
              <h2 id="task-modal-title" className="mt-1 text-xl font-extrabold">
                {mode === 'create' ? 'Create task' : 'Edit task'}
              </h2>
            </div>
            <button className={iconButton} type="button" title="Close" aria-label="Close" onClick={onClose}>
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <div className="grid grid-cols-2 gap-3.5 p-[18px] max-md:grid-cols-1">
            <label className={cn(labelClasses, 'col-span-full')}>
              <span className={labelTextClasses}>Title</span>
              <input
                className={inputClasses}
                autoFocus
                value={draft.title}
                onChange={(event) => updateDraft({ title: event.target.value })}
                required
              />
            </label>

            <label className={cn(labelClasses, 'col-span-full')}>
              <span className={labelTextClasses}>Description</span>
              <textarea
                className={cn(inputClasses, 'resize-y')}
                rows={5}
                value={draft.description}
                onChange={(event) => updateDraft({ description: event.target.value })}
                required
              />
            </label>

            <label className={labelClasses}>
              <span className={labelTextClasses}>Assignee</span>
              <input
                className={inputClasses}
                list={assigneeListId}
                value={draft.assignee}
                onChange={(event) => updateDraft({ assignee: event.target.value })}
                required
              />
              <datalist id={assigneeListId}>
                {assignees.map((assignee) => (
                  <option key={assignee} value={assignee} />
                ))}
              </datalist>
            </label>

            <label className={labelClasses}>
              <span className={labelTextClasses}>Status</span>
              <select
                className={inputClasses}
                value={draft.status}
                onChange={(event) => updateDraft({ status: event.target.value as TaskDraft['status'] })}
              >
                {STATUS_META.map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.label}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClasses}>
              <span className={labelTextClasses}>Priority</span>
              <select
                className={inputClasses}
                value={draft.priority}
                onChange={(event) => updateDraft({ priority: event.target.value as TaskDraft['priority'] })}
              >
                {PRIORITY_META.map((priority) => (
                  <option key={priority.id} value={priority.id}>
                    {priority.label}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClasses}>
              <span className={labelTextClasses}>Tags</span>
              <input
                className={inputClasses}
                value={draft.tags.join(', ')}
                onChange={(event) => updateDraft({ tags: normalizeTags(event.target.value) })}
              />
            </label>
          </div>

          <footer className={modalActions}>
            <button className={textButton} type="button" onClick={onClose}>
              Cancel
            </button>
            <button className={primaryButton} type="submit" disabled={!canSave}>
              <Save size={17} aria-hidden="true" />
              Save
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
