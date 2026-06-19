# Technical Documentation

## Topic

This document explains the most complex technical decision in the project: making optimistic task movement work correctly with rollback, undo/redo, and simulated real-time collaboration.

The same topic is also discussed in `docs/technical-decision.md`, but this root-level file is included so the technical write-up is easy to find during review.

## Why This Was Complex

Moving a task between columns looks simple, but the assignment requires several behaviors to work together:

- The UI should update immediately.
- A simulated API request should take 2 seconds.
- The request should randomly fail 10% of the time.
- Failed updates should roll back.
- Successful updates should remain undoable.
- Failed updates should not remain in undo/redo history.
- Simulated collaborator changes should not overwrite local edits silently.
- Race conditions should be handled safely.

These requirements overlap, so the solution cannot treat drag-and-drop, rollback, undo/redo, and collaboration as completely separate features.

## The Chosen Design

When the user drags a task to another column, the app performs an optimistic update.

That means:

1. The task moves immediately in the UI.
2. The task gets a syncing state.
3. A history entry is created.
4. A simulated API request starts.
5. A unique request ID is attached to that pending update.

After 2 seconds, the simulated API request either succeeds or fails.

If it succeeds:

- the syncing state is removed
- a success toast is shown
- the history entry remains available for undo

If it fails:

- the task status rolls back
- the syncing state is removed
- the matching history entry is removed
- an error toast is shown

## Why Request IDs Are Used

Request IDs are used to avoid stale async updates.

Example:

1. User moves a task from Todo to In Progress.
2. A simulated API request starts.
3. Before it finishes, the user undoes that move or reloads the task dataset.
4. The original request completes later.

Without a request ID and timer cleanup, the late response could incorrectly mutate state that no longer represents that request.

With request IDs, the app checks whether the completed request is still the active pending request for that task. If it is not active anymore, the response is ignored.

This keeps optimistic updates predictable.

## Undo And Redo

Undo/redo is implemented with a history stack.

Each history entry stores patches with:

- the task ID
- the previous task state
- the next task state

Undo applies the previous state. Redo applies the next state.

The history stack stores user actions such as:

- creating a task
- editing a task
- moving a task between columns

The history stack is capped at 50 actions.

## Rollback And History

Rollback must also update history.

If a simulated API request fails, that optimistic move is no longer a valid user action. It should not remain undoable or redoable.

So rollback removes the matching history entry from both stacks.

This keeps the undo/redo UI honest. The user only sees actions that actually succeeded.

## Real-Time Simulation

The app simulates external collaborator work every 10-15 seconds.

Each cycle has two phases:

- a collaborator starts editing a random task and presence is shown
- a few seconds later, that collaborator finishes and the task receives a remote change

The external update can:

- move a task
- change priority
- change assignee
- edit the description
- add a tag

Remote collaborator updates are not added to local undo history. Undo should represent the local user's actions, not another user's changes.

## Conflict Resolution

If the user is editing a task and the simulated collaborator finishes changing the same task while the local draft has edits, the app shows a conflict modal.

The edit flow also stores the task version that was opened. On save, the app compares that base version with the current task. If the task changed after the modal opened and the local draft has edits, the save is paused and the conflict modal is shown.

This also handles the case where the user opens a task while another collaborator is active, waits until that collaborator finishes, and only then starts typing. The opened draft is still based on the old version, so saving local edits opens the conflict modal instead of overwriting the newer task.

The user can choose:

- **Keep mine**: save the local draft and ignore the remote update.
- **Take theirs**: apply the remote version and discard the local draft.
- **Merge**: combine both versions.

The merge strategy is intentionally simple:

- keep the local title
- keep the local priority
- keep the local assignee
- use the remote task as the base version
- combine tags
- merge unique description lines

This is not a full CRDT implementation, but it is a practical and explainable reconciliation strategy for this assignment.

## Trade-Offs

The app uses in-memory state only. A production app would usually include:

- server-side persistence
- real request cancellation
- stronger version tracking
- deterministic conflict tests
- a richer text merge algorithm

The app also uses native drag-and-drop to keep dependencies small. A production board might use a drag-and-drop library for better mobile and keyboard support.

## Important Files

- `src/features/task-board/state/useTaskBoard.ts`: optimistic updates, rollback, undo/redo, real-time simulation, conflict handling.
- `src/features/task-board/context/TaskBoardContext.tsx`: board state context and memoized selectors for filtered/grouped tasks.
- `src/features/task-board/state/taskLogic.ts`: pure task, filter, history, and merge logic.
- `src/features/task-board/components/ConflictModal.tsx`: conflict resolution UI.
- `src/features/task-board/hooks/useVirtualWindow.ts`: virtualization used by the optional 1200-task performance dataset.
- `docs/technical-decision.md`: longer blog-style version of this decision.

## Conclusion

The main decision was to treat optimistic updates as real local actions that are temporarily uncertain.

They update the UI immediately and enter history immediately, but they are tied to request IDs. If the simulated API rejects the update, the app rolls back the task and removes the failed action from history.

This gives the app a fast user experience while still handling failure, undo/redo, and collaboration in a predictable way.
