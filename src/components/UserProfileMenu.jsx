import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  FileText,
  Bell,
  LogOut,
  LogIn,
  UserPlus,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LogoutModal from './LogoutModal';

function getInitials(name, email) {
  const source = (name || email || 'F').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function UserProfileMenu() {
  const { user, displayName, loading, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    setLogoutError('');
    const { error } = await signOut();
    setLoggingOut(false);

    if (error) {
      setLogoutError(error.message || 'Unable to log out. Please try again.');
      return;
    }

    setLogoutModalOpen(false);
    setMenuOpen(false);
    navigate('/login', {
      replace: true,
      state: { message: 'You have been logged out safely.' },
    });
  };

  if (loading) {
    return (
      <div className="h-9 w-24 rounded-xl bg-[#F8F0F3] border border-[#E8DDE1] animate-pulse" />
    );
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2 pl-2 border-l border-[#E8DDE1]">
        <Link
          to="/login"
          className="btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
        >
          <LogIn className="w-3.5 h-3.5" />
          Log In
        </Link>
        <Link
          to="/signup"
          className="btn-primary hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Sign Up
        </Link>
      </div>
    );
  }

  const initials = getInitials(displayName, user.email);

  return (
    <>
      <div className="relative pl-2 border-l border-[#E8DDE1]" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-[#F8F0F3] transition-colors cursor-pointer"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
        >
          <div className="w-8 h-8 rounded-full bg-[#701C35] text-[#FFFFFF] text-xs font-semibold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="hidden xl:block text-left leading-tight">
            <p className="text-xs font-semibold text-[#2B1720] max-w-[130px] truncate">
              {displayName}
            </p>
            <p className="text-[11px] text-[#75636B] max-w-[130px] truncate">{user.email}</p>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#75636B] transition-transform ${
              menuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#FFFFFF] border border-[#E8DDE1] shadow-lg py-2 z-50"
          >
            <div className="px-4 py-3 border-b border-[#E8DDE1] bg-[#F8F0F3]/60">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#701C35] truncate">{displayName}</p>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF8E5] border border-[#F5C542] text-[10px] font-semibold text-[#2B1720]">
                  <ShieldCheck className="w-3 h-3 text-[#701C35]" />
                  Signed In
                </span>
              </div>
              <p className="text-xs text-[#75636B] truncate mt-0.5">{user.email}</p>
            </div>

            <div className="py-1.5 px-2 space-y-0.5">
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#2B1720] hover:bg-[#F8F0F3] hover:text-[#701C35]"
              >
                <LayoutDashboard className="w-4 h-4 text-[#701C35]" />
                Dashboard
              </Link>
              <Link
                to="/my-reports"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#2B1720] hover:bg-[#F8F0F3] hover:text-[#701C35]"
              >
                <FileText className="w-4 h-4 text-[#701C35]" />
                My Reports
              </Link>
              <Link
                to="/notifications"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#2B1720] hover:bg-[#F8F0F3] hover:text-[#701C35]"
              >
                <Bell className="w-4 h-4 text-[#701C35]" />
                Notifications
              </Link>
            </div>

            <div className="pt-1.5 mt-1 border-t border-[#E8DDE1] px-2">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setLogoutError('');
                  setLogoutModalOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#701C35] hover:bg-[#F8F0F3] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Log Out
              </button>
            </div>
          </div>
        )}
      </div>

      <LogoutModal
        open={logoutModalOpen}
        loading={loggingOut}
        error={logoutError}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </>
  );
}
