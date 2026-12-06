import React, { useEffect, useState } from 'react';
import { useAdmin } from '../context/AdminContext';

export default function ChangePasswordModal() {
  const {
    passwordModalOpen,
    setPasswordModalOpen,
    changePassword,
    showToast,
  } = useAdmin();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!passwordModalOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') setPasswordModalOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [passwordModalOpen, setPasswordModalOpen]);

  if (!passwordModalOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setSaving(true);
    const res = await changePassword({ currentPassword, newPassword });
    setSaving(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordModalOpen(false);
    showToast('Admin password updated securely');
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Change Admin Password"
      onClick={(e) => {
        if (e.target === e.currentTarget) setPasswordModalOpen(false);
      }}
      className="fixed inset-0 z-50 bg-charcoal/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-surface rounded-2xl border border-hairline shadow-2xl max-w-sm w-full p-5 sm:p-6 space-y-4 animate-slide-up"
      >
        <div className="space-y-1">
          <h3 className="text-base font-bold text-charcoal">Update Admin Password</h3>
          <p className="text-xs text-muted">
            Updating your password revokes older sessions automatically.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-charcoal mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-charcoal mb-1">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-charcoal mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
            />
          </div>
        </div>

        {error && (
          <p className="text-xs font-medium text-wine bg-blush px-3 py-2 rounded-xl">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setPasswordModalOpen(false)}
            className="px-3.5 py-1.5 rounded-full border border-hairline text-xs font-medium text-charcoal hover:bg-canvas"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-1.5 rounded-full bg-wine hover:bg-wineHover disabled:opacity-60 text-white text-xs font-semibold"
          >
            {saving ? 'Saving...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
