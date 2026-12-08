import { LogOut, X, Loader2 } from 'lucide-react';

export default function LogoutModal({ open, loading, error, onClose, onConfirm }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B1720]/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-modal-title"
    >
      <div className="bg-[#FFFFFF] rounded-2xl max-w-md w-full border border-[#E8DDE1] shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8DDE1] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F8F0F3] text-[#701C35] flex items-center justify-center">
              <LogOut className="w-4 h-4" />
            </div>
            <h2 id="logout-modal-title" className="text-base font-bold text-[#701C35]">
              Confirm Logout
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1.5 rounded-lg text-[#75636B] hover:text-[#701C35] hover:bg-[#F8F0F3] cursor-pointer disabled:opacity-50"
            aria-label="Close logout confirmation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          <p className="text-sm text-[#2B1720]">
            Are you sure you want to log out of your Findly campus account?
          </p>
          <p className="text-xs text-[#75636B]">
            You will need to sign back in to view your Dashboard, My Reports, Claim Verification,
            Notifications, and Admin Dashboard.
          </p>
          {error && (
            <div className="rounded-xl bg-[#F8F0F3] border border-[#701C35]/40 p-3 text-xs font-medium text-[#701C35]">
              {error}
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-[#F8F0F3] border-t border-[#E8DDE1] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="btn-outline px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Logging Out...
              </>
            ) : (
              <>
                <LogOut className="w-3.5 h-3.5" />
                Yes, Log Out
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
