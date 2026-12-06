import React, { useEffect } from 'react';
import { useAdmin } from '../context/AdminContext';

export default function ConfirmModal() {
  const { confirmState, closeConfirmModal } = useAdmin();

  useEffect(() => {
    if (!confirmState.open) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') closeConfirmModal();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmState.open, closeConfirmModal]);

  if (!confirmState.open) return null;

  function handleConfirm() {
    const fn = confirmState.onConfirm;
    closeConfirmModal();
    if (typeof fn === 'function') fn();
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) closeConfirmModal();
      }}
      className="fixed inset-0 z-50 bg-charcoal/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-surface rounded-2xl border border-hairline shadow-2xl max-w-xs w-full p-5 space-y-4 animate-slide-up">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-charcoal">{confirmState.title}</h3>
          <p className="text-xs text-muted leading-relaxed">{confirmState.message}</p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={closeConfirmModal}
            className="px-3.5 py-1.5 rounded-full border border-hairline text-xs font-medium text-charcoal hover:bg-canvas"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-3.5 py-1.5 rounded-full bg-wine hover:bg-wineHover text-white text-xs font-medium"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
