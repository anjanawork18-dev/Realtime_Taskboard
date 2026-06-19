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

- **State Management**: Custom hooks with React context for centralized board state
- **Pure Logic**: Separated business logic in `taskLogic.ts` for testability
- **Components**: Focused, memoized components for performance
- **Styling**: Tailwind CSS with custom theme tokens
- **Virtualization**: Fixed-height row virtualization for large lists

## Project Structure

```
src/
  features/task-board/
    state/              Task logic, history, undo/redo
    context/            Board state provider
    components/         UI components
    data/               Mock task data
    hooks/              Virtualization hook
  shared/               Common utilities and theme
```

## Documentation

- `TECHNICAL_DOCUMENTATION.md`: Technical implementation details
- `docs/technical-decision.md`: Optimistic update design rationale
