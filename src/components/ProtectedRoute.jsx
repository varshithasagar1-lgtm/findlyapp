import { Navigate, useLocation } from 'react-router-dom';
import { Loader2, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="bg-[#FFFFFF] border border-[#E8DDE1] rounded-2xl p-8 shadow-sm text-center space-y-3 max-w-sm w-full">
          <div className="w-12 h-12 rounded-2xl bg-[#F8F0F3] text-[#701C35] flex items-center justify-center mx-auto">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <p className="text-sm font-semibold text-[#701C35]">Checking your session...</p>
          <p className="text-xs text-[#75636B]">Verifying campus authentication with Supabase.</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
          message: 'Please log in to access this page.',
        }}
      />
    );
  }

  return children;
}

export function AuthNoticeBadge() {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#75636B]">
      <Lock className="w-3 h-3 text-[#701C35]" />
      Protected
    </span>
  );
}
