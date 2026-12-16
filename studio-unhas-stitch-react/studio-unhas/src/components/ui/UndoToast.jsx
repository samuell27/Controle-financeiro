import React from 'react';
import { RotateCcw, X } from 'lucide-react';

export function UndoToast({ item, onDismiss }) {
  if (!item) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md"
    >
      <div className="flex items-center justify-between gap-3 bg-on-surface text-surface-container px-4 py-3 rounded-md shadow-xl">
        <span className="text-sm font-medium leading-snug">{item.label}</span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              item.restoreFn();
              onDismiss();
            }}
            className="min-h-[36px] px-3 rounded-sm bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Desfazer
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dispensar aviso"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-sm opacity-80 hover:opacity-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
