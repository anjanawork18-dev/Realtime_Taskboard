# Technical Decision: Optimistic Updates With Local History

One of the more complex decisions in this task board was how to make optimistic status updates work together with undo/redo and simulated real-time collaboration.

At first glance, moving a task between columns sounds simple: update the task status and re-render the board. The assignment makes that harder in a good way. A status change should feel instant, but it also needs to simulate an API request, show loading state, randomly fail, roll back safely, and still behave correctly if the user presses undo or if another simulated collaborator changes data nearby.

This write-up explains the approach I used and why.

## The Problem

The board has three different kinds of changes:

1. **Local user changes** such as creating a task, editing a task, or moving a task.
2. **Optimistic changes** where the local user moves a task and the UI updates before the simulated API confirms it.
3. **Remote changes** from the real-time collaborator simulation.

These changes cannot all be treated the same way.

Local user changes should be undoable. Optimistic changes should also be undoable if they succeed, but they must disappear from history if the simulated API fails. Remote changes should not be undoable by the local user because they represent another user's work.

That distinction shaped the design.

## The Chosen Approach

When a user drags a task to another column, the app immediately updates the task's status in local state. This gives the user a fast, responsive experience. The task also gets a pending sync state so the UI can show that the change is still being confirmed.

At the same time, the app creates two pieces of metadata:

- a **history entry** describing the before and after state
- a **request ID** identifying the simulated API request

The history entry allows undo/redo. The request ID protects the app from stale async responses.

After two seconds, the simulated API call resolves. It has a 90% chance to succeed and a 10% chance to fail. If it succeeds, the pending state is removed. If it fails, the app rolls the task back and removes the failed action from the history stack.

## Why Request IDs Matter

Without request IDs, a delayed simulated API response could accidentally overwrite a newer user action.

For example:

1. The user moves a task from Todo to In Progress.
2. A simulated API request starts.
3. Before that request finishes, the user undoes the move or reloads the dataset.
4. The original request completes later.

If the app blindly handled that late response, it could mutate state for a request that is no longer active. That would feel broken and could make the board disagree with the user's latest action.

To avoid this, every optimistic move gets a unique request ID. When the simulated response returns, the app checks whether that request ID is still the active pending request for the task. If not, the response is stale and is ignored.

This is a small detail, but it is important for race-condition safety.

## How Rollback Interacts With Undo/Redo

Undo/redo is built around history patches. Each history entry stores the task's previous state and next state.

For example, moving a task from Todo to Done creates a patch like this:

```text
before: task with status "todo"
after:  task with status "done"
```

Undo applies the `before` state. Redo applies the `after` state.

The tricky part is failed optimistic updates. If a move fails, that action should not remain in undo history. The user should not be able to redo a change that the simulated API rejected.

So rollback does two things:

1. Restores the task to its previous status.
2. Removes the matching history entry from both the undo and redo stacks.

This keeps the history model honest. Only successful local actions remain undoable.

There is also an edge case where the user may undo an optimistic move before the simulated API response returns. In that case, rollback is still safe because the task is already back at the previous state. The request ID and history cleanup keep the result predictable.

## Why Remote Changes Are Not Added To History

The simulated collaborator changes are treated as remote source-of-truth events. They can update task status, priority, assignee, description, or tags.

I chose not to add these remote changes to the local undo stack. Undo should mean "undo my last action," not "undo someone else's action." This mirrors real collaborative tools, where local history and remote synchronization are usually separate concepts.

Remote work is modeled in two phases. First, a collaborator starts editing and the task shows a presence indicator. A few seconds later, that collaborator finishes and the task receives the actual remote change. This makes the conflict path realistic: the local user can open a task while someone else is still working, then collide with the finished remote version later.

Remote changes are visible to the user through toast notifications and presence indicators.

## Conflict Handling

The most sensitive remote-change case is when the local user is editing a task and the simulated collaborator updates that same task.

Silently applying the remote update would be dangerous because it could overwrite the local draft. Silently ignoring the remote update would also be wrong because the user would save stale data without knowing it.

Instead, the app opens a conflict modal.

The same protection also runs when the user saves. The edit modal remembers the task version that was opened. If the current task version has moved on and the local draft contains edits, saving opens the conflict modal instead of overwriting the collaborator's finished work.

This covers a subtle flow: the user opens a task while another collaborator is active, the collaborator finishes, and only then the local user edits something. The modal is still based on the older opened version, so saving those edits becomes a real conflict.

The conflict modal gives three choices:

- **Keep mine**: save the local draft and ignore the remote version.
- **Take theirs**: apply the remote version and discard the local draft.
- **Merge**: combine both versions.

The merge strategy is intentionally simple and explainable:

- keep the local title
- keep the local priority
- keep the local assignee
- use the remote task as the base version
- combine tags from both versions
- merge unique description lines

This is not a full CRDT or operational transformation system, but it demonstrates a practical reconciliation strategy that a reviewer can understand quickly.

## Why This Design Fits The Assignment

The assignment asks for optimistic updates, rollback, race-condition handling, real-time simulation, conflict handling, and undo/redo. These features overlap heavily. A weak implementation might handle each feature separately, but then edge cases would leak between them.

This design keeps the rules clear:

- local user actions go into history
- remote collaborator actions do not
- optimistic moves are local actions, but only stay in history if they survive the simulated API response
- request IDs protect against stale async responses
- editing conflicts are resolved by explicit user choice

That separation makes the code easier to reason about.

## Trade-Offs

The biggest trade-off is that the app uses in-memory state only. A real production app would likely move some of this logic into a server sync layer, use real request cancellation, and store server versions or vector clocks.

The merge strategy is also intentionally lightweight. It works well enough for this assignment, but a production collaborative editor would need a stronger model for text merging, especially for long descriptions with overlapping edits.

Another trade-off is using native drag-and-drop instead of a dedicated drag-and-drop library. Native drag-and-drop keeps dependencies small, but a library would provide smoother mobile support and richer accessibility patterns.

## What I Would Improve Next

If I continued the project, I would improve this area in a few ways:

- add deterministic tests around optimistic rollback timing
- expose a developer control to force the next simulated API request to fail
- add a debug button to force a conflict on the currently edited task
- persist tasks and history to localStorage
- use a stronger text merge strategy for descriptions
- add integration tests for drag-and-drop and conflict resolution

## Conclusion

The main decision was to treat optimistic updates as real local actions with temporary uncertainty. They enter the UI and history immediately, but they are tied to request IDs so they can be confirmed or removed safely.

That approach keeps the interface fast while still handling failure, undo/redo, and remote collaboration in a predictable way. It also keeps the code organized around clear ownership: local actions, remote events, and conflict resolution each have their own rules.
