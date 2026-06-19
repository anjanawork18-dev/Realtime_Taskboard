import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '../../../shared/lib/cn';
import { smallIconButton } from '../../../shared/lib/uiClasses';
import type { Toast } from '../state/useTaskBoard';

interface ToastStackProps {
  toasts: Toast[];
  onDismiss: (toastId: string) => void;
}

const toastIcon = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
};

const toastAccent = {
  info: 'border-l-board-accent',
  success: 'border-l-board-success',
  warning: 'border-l-board-warning',
  error: 'border-l-board-danger',
};

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div
      className="fixed bottom-[18px] right-[18px] z-[70] grid w-[min(390px,calc(100vw-36px))] gap-2.5"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const Icon = toastIcon[toast.type];

        return (
          <div
            className={cn(
              'grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2.5 rounded-lg border border-l-4 border-board-border bg-board-panel p-3 shadow-board dark:shadow-board-dark',
              toastAccent[toast.type],
            )}
            key={toast.id}
            role="status"
          >
            <Icon size={18} aria-hidden="true" />
            <div>
              <strong className="block text-sm font-extrabold">{toast.title}</strong>
              {toast.message ? <p className="mt-1 text-xs leading-snug text-board-muted">{toast.message}</p> : null}
            </div>
            <button
              className={smallIconButton}
              type="button"
              title="Dismiss"
              aria-label="Dismiss notification"
              onClick={() => onDismiss(toast.id)}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
