import { TaskBoardPage, TaskBoardProvider } from '@/features/task-board';
import { ThemeProvider } from '@/shared/context/ThemeContext';

export default function App() {
  return (
    <ThemeProvider>
      <TaskBoardProvider>
        <TaskBoardPage />
      </TaskBoardProvider>
    </ThemeProvider>
  );
}
