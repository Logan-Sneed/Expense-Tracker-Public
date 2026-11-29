'use client';
import { useEffect, useId, useRef } from 'react';
import { containDialogFocus } from '@/lib/dialog';
interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void | boolean;
  onClose: () => void;
  danger?: boolean;
  error?: string;
}
export default function ConfirmDialog({ title, description, confirmLabel, onConfirm, onClose, danger = false, error }: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element?.showModal();
    element?.querySelector<HTMLButtonElement>('[data-cancel]')?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      element?.close();
      document.body.style.overflow = previousOverflow;
      if (trigger?.isConnected) trigger.focus();
      else document.querySelector<HTMLButtonElement>('.header-actions .button-primary')?.focus();
    };
  }, []);
  return <dialog onKeyDown={containDialogFocus} ref={dialog} className="expense-dialog confirm-dialog" aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="dialog-heading"><h2 id={titleId}>{title}</h2><button type="button" className="icon-button" aria-label="Close confirmation" onClick={onClose}><span aria-hidden="true">×</span></button></div>
    <p className="dialog-description" id={descriptionId}>{description}</p>
    {error && <p className="notice notice-error" role="alert">{error}</p>}
    <div className="dialog-actions"><button type="button" data-cancel className="button button-secondary" onClick={onClose}>Cancel</button><button type="button" className={'button ' + (danger ? 'button-danger' : 'button-primary')} onClick={() => { if (onConfirm() !== false) onClose(); }}>{confirmLabel}</button></div>
  </dialog>;
}

