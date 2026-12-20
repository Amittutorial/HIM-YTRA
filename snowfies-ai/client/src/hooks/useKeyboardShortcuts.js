import { useEffect } from 'react';

/**
 * Registers global keyboard shortcuts for SNOWFIES AI workspace.
 */
export function useKeyboardShortcuts({ onNewChat, onFocusSearch, onFocusInput, onToggleSidebar, onEscape }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      const target = e.target;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        onEscape?.();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        onNewChat?.();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onFocusSearch?.();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        onToggleSidebar?.();
        return;
      }

      if (e.key === '/' && !isEditable && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        onFocusInput?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNewChat, onFocusSearch, onFocusInput, onToggleSidebar, onEscape]);
}
