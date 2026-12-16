import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export function Sheet({ open, onClose, title, subtitle, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] flex flex-col bg-surface-container text-on-surface rounded-t-xl sm:rounded-lg hairline-card shadow-xl overflow-hidden">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-outline-strong" />
        </div>

        <div className="flex items-start justify-between gap-3 px-6 pt-4 pb-3 border-b border-outline">
          <div>
            <h2 id="sheet-title" className="text-[20px] font-semibold tracking-tight text-on-surface">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[13px] font-medium text-on-surface-variant mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-surface-low text-on-surface-variant hover:text-on-surface transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 pb-safe">{children}</div>
      </div>
    </div>
  );
}
