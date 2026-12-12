import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';

const ConfirmContext = createContext(null);

/**
 * Promise-based confirmation dialog (replaces window.confirm):
 *   const confirm = useConfirm();
 *   if (await confirm({ title: 'Delete gym?', tone: 'danger' })) { ... }
 */
export function ConfirmProvider({ children }) {
  const [options, setOptions] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback((opts) => {
    setOptions(opts);
    return new Promise((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = (result) => {
    resolver.current?.(result);
    resolver.current = null;
    setOptions(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal open={Boolean(options)} onClose={() => close(false)} title={options?.title} size="sm">
        {options?.message && <p className="text-sm leading-relaxed text-fg-soft">{options.message}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => close(false)}>
            {options?.cancelLabel ?? 'Cancel'}
          </Button>
          <Button variant={options?.tone === 'danger' ? 'danger' : 'dark'} onClick={() => close(true)} data-autofocus>
            {options?.confirmLabel ?? 'Confirm'}
          </Button>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm must be used inside <ConfirmProvider>');
  return confirm;
}
