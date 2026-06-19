import { TaskBoardPage } from '../features/task-board/components/TaskBoardPage';
import { TaskBoardProvider } from '../features/task-board/context/TaskBoardContext';
import { ThemeProvider } from '../shared/context/ThemeContext';

export default function App() {
  return (
    <ThemeProvider>
      <TaskBoardProvider>
        <TaskBoardPage />
      </TaskBoardProvider>
    </ThemeProvider>
  );
}
