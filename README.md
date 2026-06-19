# Real-Time Collaborative Task Board

This project implements the task board assignment from `task.md` using React 18, TypeScript, and Vite. It is a Kanban-style board with real-time simulation, optimistic updates, rollback behavior, conflict handling, virtualization for large task lists, and an undo/redo system.

The goal of the implementation is to show clean React structure, careful state handling, performance awareness, and explainable decisions for ambiguous requirements.

## Run The App

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Then open the local URL shown by Vite, usually:

```text
http://127.0.0.1:5173
```

Run tests:

```bash
npm test
```

Run a production build:

```bash
npm run build
```

## Requirement Coverage

### Part 1: Core Functionality

**Task List Display**

- Tasks are displayed in three columns: Todo, In Progress, and Done.
- Each task card shows title, description, priority, assignee, tags, and created date.
- Each task has a status value: `todo`, `in-progress`, or `done`.
- Tasks can be dragged between columns using native browser drag-and-drop.
- Moving a task between columns updates its status.

**Task Creation**

- The **New task** button opens a modal form.
- Required fields are title, description, and assignee.
- Optional fields include priority, status, and tags.
- New tasks are added immediately to the board.

**Basic Filtering**

- The toolbar supports filtering by assignee.
- The toolbar supports filtering by priority.
- Search works across task title, description, and tags.
- The clear filter button resets all filters.

**State And Structure**

- The app uses React hooks and functional components only.
- TypeScript types are defined for tasks, drafts, filters, history entries, conflicts, and pending updates.
- Pure task logic is separated from UI logic in `src/features/task-board/state/taskLogic.ts`.
- Main board orchestration is handled in `src/features/task-board/state/useTaskBoard.ts`.
- Board state is provided through `TaskBoardProvider` in `src/features/task-board/context/TaskBoardContext.tsx`.
- Page UI is split into focused components for the header, toolbar, board view, and overlays.

### Part 2: Advanced Features

**Optimistic Updates With Rollback**

- Dragging a task to another column updates the UI immediately.
- A simulated API request is modeled with a 2-second `setTimeout`.
- While the simulated request is pending, the task card shows a syncing state.
- A task cannot be moved again while its current status change is still syncing.
- There is a 10% random failure rate.
- If the simulated request fails, the task rolls back to its previous status.
- A toast notification explains whether the update synced or failed.
- Request IDs are used so stale simulated responses do not overwrite newer task changes.

**Real-Time Simulation**

- The app simulates another user starting work on a task every 10-15 seconds.
- The collaborator stays visible briefly, then finishes the change a few seconds later.
- External changes can move a task, change priority, reassign a task, edit a description, or add a tag.
- Toast notifications announce when collaboration starts and when external changes land.
- Presence indicators show when a simulated collaborator is editing a task, but they do not block the local user from opening it.
- If another user finishes changing the task currently open in the edit modal, the app keeps the local draft and prevents silent overwrites.

**Conflict Resolution**

- The conflict modal appears when a simulated external update affects the same task the local user is editing.
- Saving also checks whether the task version changed after the edit modal was opened.
- If the user has local draft edits on top of an older version, the same conflict modal appears before saving.
- If the collaborator finishes before the local user types anything, the old draft stays open; editing and saving afterward still triggers conflict because the opened version is stale.
- The modal shows a comparison between the local draft and the remote change.
- The user can choose **Keep mine**, **Take theirs**, or **Merge**.
- **Keep mine** saves the local draft and ignores the remote task version.
- **Take theirs** applies the remote version and discards the local draft.
- **Merge** keeps the local title, priority, and assignee, uses the remote task as the base version, unions tags, and combines unique description lines.

**Performance Optimization**

- The app starts with 30 curated tasks so the board is easy to inspect.
- The toolbar includes a **Use 1200 tasks** button to load the performance dataset for the 1000+ task requirement.
- Each column is virtualized, so only visible task cards plus a small overscan are rendered.
- Filtering and grouping are memoized in `TaskBoardProvider`.
- Task cards are memoized with `React.memo`.
- State updates replace only the changed task object, which helps unchanged cards keep stable references.
- Expensive task operations are kept in pure helpers so they are easier to test and reason about.

**Error Handling**

- The root app is wrapped in an error boundary using `react-error-boundary`.
- Form validation prevents invalid task creation or editing.
- Failed optimistic updates show an error toast and rollback safely.

### Part 3: Expert Challenge

I chose **Option A: Advanced State Management**.

The app includes an undo/redo system:

- Tracks task creation, task edits, and status changes.
- Supports a maximum history size of 50 actions.
- Supports keyboard shortcuts:
  - `Ctrl+Z` or `Cmd+Z` to undo.
  - `Ctrl+Shift+Z` or `Cmd+Shift+Z` to redo.
- Toolbar buttons show the next action that will be undone or redone.
- Rollback logic removes failed optimistic actions from history so failed updates do not remain undoable.

Option B and Option C were not selected as the expert challenge. However, the app still includes partial collaboration features from Option C, including simulated presence, advisory edit warnings, and a conflict modal.

## How The App Works

### Task Data

The app starts with 30 curated mock tasks from `src/features/task-board/data/mockTasks.ts`. The first few tasks match the assignment starter data, and the remaining tasks are intentionally different so they are easy to identify during review.

The toolbar also has a **Use 1200 tasks** button. That loads a larger generated dataset to demonstrate the 1000+ task performance and virtualization requirement.

Each task has:

- `id`
- `title`
- `description`
- `status`
- `priority`
- `assignee`
- `tags`
- `createdAt`
- `updatedAt`
- `version`

### Board Rendering

`App.tsx` is intentionally thin. It only mounts `TaskBoardProvider` and `TaskBoardPage`.

`TaskBoardProvider` owns the board context inside the task-board feature. It wraps `useTaskBoard`, derives assignees, filtered tasks, grouped columns, and active filter count, then exposes that state through `useTaskBoardContext`.

`TaskBoardPage` composes the visible UI:

- `BoardHeader`
- `BoardToolbar`
- `BoardView`
- `BoardOverlays`

Each `BoardColumn` uses `useVirtualWindow` to calculate which task rows should be visible. This keeps the UI smooth even with a large task dataset.

Each visible task is rendered by `TaskCard`.

### Creating A Task

1. Click **New task**.
2. Fill in title, description, and assignee.
3. Choose optional status, priority, and tags.
4. Click **Save**.
5. The task is inserted into state and a history entry is created for undo.

### Editing A Task

1. Click the edit icon on a task card.
2. The edit modal opens with the current task values.
3. Update the fields.
4. Click **Save**.
5. The task is updated, its version increases, and a history entry is created.

If a simulated collaborator is currently editing the task, the app shows a warning toast but still lets the local user open it. When that collaborator finishes, the board receives a newer task version.

When saving, the app compares the draft against the task version that was opened. If another collaborator finished an update before the local save and the local user changed the draft, the conflict modal appears instead of overwriting their update. If the user did not change the draft, the modal refreshes to the latest version.

### Moving A Task

1. Drag a task card from one column to another.
2. The UI updates immediately.
3. The task shows a syncing badge.
4. After 2 seconds, the simulated API request either succeeds or fails.
5. On success, the syncing state is removed and a success toast appears.
6. On failure, the task status rolls back and an error toast appears.

### Real-Time Simulation

The app schedules simulated collaborator work every 10-15 seconds. Each cycle selects a random task, shows a presence indicator, then applies the collaborator's finished change a few seconds later.

If the changed task is not currently being edited locally, the app applies the remote update when the simulated collaborator finishes.

If the changed task is currently being edited locally and the local draft has edits, the app opens the conflict modal. If the local draft has not changed yet, the app keeps the opened draft stale so saving later can still detect conflict if the user edits.

### Undo And Redo

Undo and redo use a history stack stored in `useTaskBoard`.

Each history entry contains one or more patches with:

- the task ID
- the previous task state
- the next task state

Undo applies the previous state. Redo reapplies the next state.

History is capped at 50 entries to avoid unbounded memory growth.

### Dark Mode And Offline Support

- The moon/sun icon toggles dark mode.
- The selected theme is stored in `localStorage`.
- Styling is implemented with Tailwind CSS utility classes and theme tokens.
- The online/offline indicator listens to browser network events.
- A production service worker in `public/sw.js` caches the app shell for basic offline support after a production build.

## How To Verify Features

**Create a task**

1. Click **New task**.
2. Enter title, description, and assignee.
3. Save.
4. Confirm the task appears in the selected status column.

**Filter and search**

1. Use the assignee dropdown.
2. Use the priority dropdown.
3. Type in the search box.
4. Confirm visible task counts and cards update.

**Drag and optimistic update**

1. Drag a task to another column.
2. Confirm the task moves immediately.
3. Confirm the syncing badge appears.
4. Wait 2 seconds.
5. Confirm either success or rollback behavior.

**Undo and redo**

1. Create, edit, or move a task.
2. Click **Undo** or press `Ctrl+Z`.
3. Confirm the previous state is restored.
4. Click **Redo** or press `Ctrl+Shift+Z`.
5. Confirm the action is reapplied.

**Conflict modal**

1. Wait until a task shows a collaborator presence badge.
2. Open that task with the edit button while the badge is visible.
3. Edit any field.
4. Wait a few seconds for the collaborator to finish, or click **Save** after the "New version available" toast appears.
5. The conflict modal appears.
6. Choose **Keep mine**, **Take theirs**, or **Merge**.

For the quickest manual check, use the 30-task review dataset and open a task as soon as its collaborator badge appears.

**Large list performance**

1. Click **Use 1200 tasks** in the toolbar.
2. Scroll each column.
3. Notice that only visible rows are rendered.
4. Use filters with the 1200-task dataset.
5. Confirm the UI stays responsive.

## Technical Documentation

The technical write-up is available in two places:

- `TECHNICAL_DOCUMENTATION.md`: root-level technical documentation for easy review.
- `docs/technical-decision.md`: longer blog-style explanation of the optimistic update decision.

## Project Structure

```text
TECHNICAL_DOCUMENTATION.md          Root-level technical documentation
tailwind.config.ts                  Tailwind theme tokens and dark mode selector
postcss.config.js                   PostCSS pipeline for Tailwind and Autoprefixer
src/
  main.tsx                        React entry point and error boundary
  app/
    App.tsx                       App-level provider composition
    styles.css                    Tailwind layers and app color variables
  features/
    task-board/
      components/
        TaskBoardPage.tsx         Page composition
        BoardHeader.tsx           Title, status, theme toggle, new task action
        BoardToolbar.tsx          Search, filters, dataset toggle, undo/redo
        BoardView.tsx             Status columns
        BoardOverlays.tsx         Modals and toasts
        BoardColumn.tsx           Column rendering and drop handling
        TaskCard.tsx              Memoized task card
        TaskModal.tsx             Create/edit modal
        ConflictModal.tsx         Conflict resolution UI
        ToastStack.tsx            Toast notifications
      context/
        TaskBoardContext.tsx      Context provider and board selectors
      data/
        mockTasks.ts              Starter and generated task data
      hooks/
        useVirtualWindow.ts       Fixed-row virtualization hook
      state/
        taskLogic.ts              Pure task, filter, history, and merge logic
        taskLogic.test.ts         Unit tests for critical logic
        useTaskBoard.ts           Main task board state orchestration
  shared/
    context/
      ThemeContext.tsx            Theme context provider and consumer hook
    hooks/
      useTheme.ts                 Re-export for theme context hook
    lib/
      cn.ts                       Class name helper
      uiClasses.ts                Shared Tailwind class tokens
public/
  sw.js                           Production service worker
docs/
  technical-decision.md           Deeper explanation of optimistic update design
```

## Tests

Unit tests are in `src/features/task-board/state/taskLogic.test.ts`.

The tests cover:

- combined filtering by assignee, priority, and search text
- tag search
- undo/redo patch application
- undoing task creation
- conflict merge behavior

Run them with:

```bash
npm test
```

## Assumptions

- The API is simulated locally with `setTimeout`.
- The real-time collaborator is simulated locally in the browser.
- Drag-and-drop uses the native browser API instead of an external drag-and-drop package.
- Styling uses Tailwind CSS with a small `src/app/styles.css` file for Tailwind layers and CSS color variables. Component styling is handled through Tailwind utilities.
- External collaborator changes are treated as remote source-of-truth events and are not added to local undo history.
- The selected expert challenge is Option A, so the advanced query builder from Option B is not implemented.
- Full CRDT or operational transformation from Option C is not implemented, but a simple conflict-resolution strategy is included.

## Important Files

- `src/features/task-board/state/useTaskBoard.ts`: optimistic updates, rollback, undo/redo, real-time simulation, conflict handling.
- `src/features/task-board/context/TaskBoardContext.tsx`: React context provider for board state and derived selectors.
- `src/features/task-board/state/taskLogic.ts`: reusable pure logic for filtering, grouping, history, task creation, task editing, and merging.
- `src/features/task-board/hooks/useVirtualWindow.ts`: virtualization logic.
- `src/features/task-board/components/ConflictModal.tsx`: conflict modal UI.
- `docs/technical-decision.md`: explanation of how optimistic updates and local history work together.
