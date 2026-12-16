import { useEffect } from 'react';

export function useKeyboardShortcuts(handlers, disabled = false) {
  useEffect(() => {
    if (disabled) return undefined;

    function onKeyDown(e) {
      const tag = e.target?.tagName?.toLowerCase();
      const isEditing =
        tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
      if (isEditing && e.key !== 'Escape') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (handlers[key]) {
        e.preventDefault();
        handlers[key](e);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers, disabled]);
}
