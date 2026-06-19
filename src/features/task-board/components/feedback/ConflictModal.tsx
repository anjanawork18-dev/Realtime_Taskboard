import { GitMerge, RotateCcw, UserCheck } from 'lucide-react';
import { normalizePersonName, normalizeTags, priorityLabel, statusLabel } from '@/features/task-board/domain';
import type { ConflictState } from '@/features/task-board/model';
import { cn } from '@/shared/lib/cn';
import {
  modalActions,
  modalBackdrop,
  modalHeader,
  modalPanel,
  primaryButton,
  textButton,
} from '@/shared/lib/uiClasses';

interface ConflictModalProps {
  conflict: ConflictState;
  onKeepLocal: () => void;
  onTakeRemote: () => void;
  onMerge: () => void;
}

export function ConflictModal({ conflict, onKeepLocal, onTakeRemote, onMerge }: ConflictModalProps) {
  const changes = getConflictChanges(conflict);
  const changedByMine = changes.filter((change) => change.mineChanged).length;
  const changedByTheirs = changes.filter((change) => change.theirsChanged).length;

  return (
    <div className={cn(modalBackdrop, 'z-50')} role="presentation">
      <div
        className={cn(modalPanel, 'max-w-[920px]')}
        role="dialog"
        aria-modal="true"
        aria-labelledby="conflict-title"
      >
        <header className={modalHeader}>
          <div>
            <span className="text-xs font-black uppercase text-board-muted">{conflict.user}</span>
            <h2 id="conflict-title" className="mt-1 text-xl font-extrabold">
              Editing conflict
            </h2>
          </div>
        </header>

        <div className="grid gap-3.5 p-[18px]">
          <section className="min-w-0 rounded-lg border border-board-border bg-board-raised p-3.5">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2.5">
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold">Changes before you decide</h3>
                <p className="mt-1 text-sm text-board-muted">{conflict.summary}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs font-bold text-board-muted">
                <span className="rounded-full border border-board-border bg-board-panel px-2 py-1">
                  Mine: {changedByMine}
                </span>
                <span className="rounded-full border border-board-border bg-board-panel px-2 py-1">
                  Theirs: {changedByTheirs}
                </span>
              </div>
            </div>

            <div className="grid gap-2.5">
              <div className="grid grid-cols-[112px_repeat(3,minmax(0,1fr))] gap-2 text-xs font-extrabold uppercase text-board-muted max-md:hidden">
                <span>Field</span>
                <span>Before</span>
                <span>Mine</span>
                <span>Theirs</span>
              </div>

              {changes.map((change) => (
                <div
                  className="grid grid-cols-[112px_repeat(3,minmax(0,1fr))] gap-2 rounded-lg border border-board-border bg-board-panel p-2.5 max-md:grid-cols-1"
                  key={change.label}
                >
                  <div className="text-xs font-extrabold text-board-muted">{change.label}</div>
                  <ConflictValue label="Before" value={change.before} multiline={change.multiline} />
                  <ConflictValue
                    label="Mine"
                    value={change.mine}
                    multiline={change.multiline}
                    changed={change.mineChanged}
                  />
                  <ConflictValue
                    label="Theirs"
                    value={change.theirs}
                    multiline={change.multiline}
                    changed={change.theirsChanged}
                  />
                </div>
              ))}

              {!changes.length ? (
                <div className="rounded-lg border border-board-border bg-board-panel p-3 text-sm font-bold text-board-muted">
                  No field-level differences were found.
                </div>
              ) : null}
            </div>
          </section>
        </div>

        <footer className={cn(modalActions, 'justify-between max-md:justify-end max-md:flex-wrap')}>
          <button className={textButton} type="button" onClick={onKeepLocal}>
            <RotateCcw size={17} aria-hidden="true" />
            Keep mine
          </button>
          <button className={textButton} type="button" onClick={onTakeRemote}>
            <UserCheck size={17} aria-hidden="true" />
            Take theirs
          </button>
          <button className={primaryButton} type="button" onClick={onMerge}>
            <GitMerge size={17} aria-hidden="true" />
            Merge
          </button>
        </footer>
      </div>
    </div>
  );
}

interface ConflictChange {
  label: string;
  before: string;
  mine: string;
  theirs: string;
  mineChanged: boolean;
  theirsChanged: boolean;
  multiline?: boolean;
}

interface ConflictValueProps {
  label: string;
  value: string;
  changed?: boolean;
  multiline?: boolean;
}

function ConflictValue({ label, value, changed = false, multiline = false }: ConflictValueProps) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-md border border-board-border bg-board-raised px-2.5 py-2 text-sm text-board-text',
        changed && 'border-board-warning/70 bg-board-warning/15',
      )}
    >
      <div className="mb-1 hidden text-[0.68rem] font-extrabold uppercase text-board-muted max-md:block">
        {label}
      </div>
      <div className={cn('break-words', multiline && 'max-h-28 overflow-auto whitespace-pre-wrap leading-snug')}>
        {value || 'Empty'}
      </div>
    </div>
  );
}

function getConflictChanges(conflict: ConflictState): ConflictChange[] {
  const rows: ConflictChange[] = [
    buildChange('Title', conflict.baseTask.title, conflict.localDraft.title, conflict.remoteTask.title),
    buildChange(
      'Description',
      conflict.baseTask.description,
      conflict.localDraft.description,
      conflict.remoteTask.description,
      true,
    ),
    buildChange(
      'Status',
      statusLabel(conflict.baseTask.status),
      statusLabel(conflict.localDraft.status),
      statusLabel(conflict.remoteTask.status),
    ),
    buildChange(
      'Priority',
      priorityLabel(conflict.baseTask.priority),
      priorityLabel(conflict.localDraft.priority),
      priorityLabel(conflict.remoteTask.priority),
    ),
    buildChange(
      'Assignee',
      normalizePersonName(conflict.baseTask.assignee),
      normalizePersonName(conflict.localDraft.assignee),
      normalizePersonName(conflict.remoteTask.assignee),
    ),
    buildChange(
      'Tags',
      formatTags(conflict.baseTask.tags),
      formatTags(conflict.localDraft.tags),
      formatTags(conflict.remoteTask.tags),
    ),
  ];

  return rows.filter((row) => row.mineChanged || row.theirsChanged);
}

function buildChange(
  label: string,
  beforeValue: string,
  mineValue: string,
  theirsValue: string,
  multiline = false,
): ConflictChange {
  const before = beforeValue.trim();
  const mine = mineValue.trim();
  const theirs = theirsValue.trim();

  return {
    label,
    before,
    mine,
    theirs,
    mineChanged: mine !== before,
    theirsChanged: theirs !== before,
    multiline,
  };
}

function formatTags(tags: string[]): string {
  const normalizedTags = normalizeTags(tags);
  return normalizedTags.length ? normalizedTags.map((tag) => `#${tag}`).join(', ') : '';
}
