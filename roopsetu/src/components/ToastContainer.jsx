import React from 'react';
import { useCatalog } from '../context/CatalogContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useCatalog();

  return (
    <div
      id="toastContainer"
      className="fixed top-16 right-4 z-[60] pointer-events-none flex flex-col items-end gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto px-4 py-2.5 rounded-full bg-charcoal text-white text-xs font-medium shadow-xl flex items-center gap-3 animate-slide-up transition-opacity duration-200 ${
            toast.fading ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <span>{toast.msg}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action.onClick();
                dismissToast(toast.id);
              }}
              className="px-2.5 py-1 rounded-full bg-wine hover:bg-wineHover text-white text-[11px] font-semibold transition-colors"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
