import { AnimatePresence, motion } from 'framer-motion';
import { Keyboard, X } from 'lucide-react';
import { useSyntaxXStore } from '../stores/useSyntaxXStore';

const SHORTCUTS = [
  { keys: ['Tab', 'Enter'], action: 'Restart current typing test' },
  { keys: ['Esc'], action: 'Close modal or exit back to Classic' },
  { keys: ['Ctrl', 'Shift', 'M'], action: 'Toggle sound on / off' },
  { keys: ['Ctrl', 'Shift', 'S'], action: 'Open / close Settings panel' },
  { keys: ['F11'], action: 'Toggle native browser fullscreen' },
  { keys: ['Space'], action: 'Submit & disintegrate active word' },
];

export function ShortcutsModal() {
  const isOpen = useSyntaxXStore((s) => s.isShortcutsOpen);
  const setOpen = useSyntaxXStore((s) => s.setShortcutsOpen);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard Shortcuts"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92%] max-w-md z-50 glass-panel-strong rounded-3xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <Keyboard className="w-5 h-5 text-[var(--sx-primary)]" />
                <h2 className="font-heading font-bold text-lg text-[var(--sx-text)]">
                  Keyboard Shortcuts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close shortcuts"
                className="p-1.5 rounded-lg text-[var(--sx-text-dim)] hover:text-[var(--sx-text)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {SHORTCUTS.map((sc) => (
                <div
                  key={sc.action}
                  className="flex items-center justify-between gap-3 py-2 px-3 rounded-xl bg-[var(--sx-bg)]/50 border border-[var(--sx-border)]"
                >
                  <span className="text-xs text-[var(--sx-text-dim)]">{sc.action}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {sc.keys.map((k, idx) => (
                      <span key={k} className="inline-flex items-center gap-1">
                        <kbd className="px-2 py-0.5 rounded-md bg-[var(--sx-surface)] border border-[var(--sx-border)] font-mono-typing text-[11px] text-[var(--sx-primary)]">
                          {k}
                        </kbd>
                        {idx < sc.keys.length - 1 && (
                          <span className="text-[10px] text-[var(--sx-text-muted)]">+</span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
