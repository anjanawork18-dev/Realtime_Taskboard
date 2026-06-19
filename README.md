# Real-Time Collaborative Task Board

A Kanban-style task board built with React 18, TypeScript, and Vite. Features real-time collaboration simulation, optimistic updates with rollback, conflict resolution, virtualization for large datasets, and undo/redo functionality.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173` in your browser.

## Features

- **Task Management**: Create, edit, and organize tasks across Todo, In Progress, and Done columns
- **Drag & Drop**: Move tasks between columns with native browser drag-and-drop
- **Filtering**: Filter by assignee, priority, and search across title, description, and tags
- **Optimistic Updates**: Immediate UI feedback with automatic rollback on failure
- **Real-Time Simulation**: Simulated collaborator activity with presence indicators and conflict detection
- **Conflict Resolution**: Merge conflicts with options to keep local changes, take remote, or merge
- **Undo/Redo**: Full history support with keyboard shortcuts (`Ctrl+Z` / `Ctrl+Shift+Z`)
- **Performance**: Virtual scrolling for smooth rendering of 1000+ tasks
- **Dark Mode**: Toggle theme with localStorage persistence
- **Offline Support**: Service worker caches app shell for basic offline functionality

## Testing

```bash
npm test
```

## Build

```bash
npm run build
```

## Architecture

- **State Management**: Context-backed model hooks grouped by board controller, task editing, status sync, collaboration, history, and feedback
- **Domain Logic**: Pure task rules grouped by task entity rules, board view rules, history, metadata, normalization, and collaboration
- **Components**: Focused, memoized components grouped by board, task, and feedback UI
- **Styling**: Tailwind CSS with custom theme tokens
- **Virtualization**: Fixed-height row virtualization for large lists

## Project Structure

```
src/
  features/task-board/
    components/
      board/            Header, toolbar, columns, and board viewport
      feedback/         Toasts, overlays, and conflict modal
      task/             Task card and task editor modal
    context/            Board provider and consumer hook
    data/
      generated-tasks/  Dataset sizes, curated seeds, generated vocabulary, and factory
      legacy-assignees/ One-time assignee migration helpers
    domain/
      board-view/       Filtering and status-column grouping rules
      collaboration/    External task change simulation rules
      history/          Undo/redo history state transforms
      task-metadata/    Status and priority labels/sort order
      task-normalization/
                        Person and tag normalization helpers
      tasks/            Task types, draft merging, create/update mutations
    hooks/              UI-focused reusable hooks
    model/
      board-controller/ Main board state orchestration hook and latest snapshot ref
      conflict-resolution/
                        Conflict state type and resolution actions
      dataset-loading/  Dataset swap/reset action
      network-status/   Online/offline browser status hook
      notifications/    Toast state, config, and types
      remote-collaboration/
                        Remote editor timers and external change scheduling
      status-sync/      Optimistic status move syncing and rollback config
      task-editing/     Modal mode, draft defaults, open/edit/save actions
      task-history/     History entry creation, empty state, undo/redo shortcuts
      timers/           Shared timer registry cleanup helpers
  shared/               Common utilities and theme
```

## Documentation

- `docs/technical-decision.md`: Optimistic update design rationale
