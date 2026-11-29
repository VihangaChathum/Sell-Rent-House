import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]">
      {toasts.map(item => (
        <div
          key={item.id}
          className="flex items-start gap-3 rounded-xl border border-border bg-white p-4 shadow-xl animate-fade-up"
        >
          {item.type === 'error' ? (
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          ) : item.type === 'info' ? (
            <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-primary">{item.title}</p>
            {item.description && <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>}
          </div>
          <button
            onClick={() => dismissToast(item.id)}
            className="text-muted-foreground hover:text-primary p-0.5"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
