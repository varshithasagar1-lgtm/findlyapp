import { useState, useEffect } from 'react';
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  LayoutDashboard,
  Search,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  FileText,
  ShieldCheck,
  Bell,
  Shield,
  Menu,
  X,
  Lock,
} from 'lucide-react';
import findlyLogo from '../assets/findly-logo.svg';
import { loadState, STATE_CHANGE_EVENT } from '../services/findlyService';
import { useAuth } from '../context/AuthContext';
import UserProfileMenu from '../components/UserProfileMenu';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Home', icon: Home, end: true },
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, protected: true },
      { to: '/browse', label: 'Browse Items', icon: Search },
    ],
  },
  {
    label: 'Reports & AI',
    items: [
      { to: '/report-lost', label: 'Report Lost Item', icon: AlertCircle },
      { to: '/report-found', label: 'Report Found Item', icon: CheckCircle2 },
      { to: '/ai-matches', label: 'AI Match Results', icon: Sparkles },
    ],
  },
  {
    label: 'My Activity',
    items: [
      { to: '/my-reports', label: 'My Reports', icon: FileText, protected: true },
      { to: '/claim-verification', label: 'Claim Verification', icon: ShieldCheck, protected: true },
      {
        to: '/notifications',
        label: 'Notifications',
        icon: Bell,
        showBadge: true,
        protected: true,
      },
    ],
  },
  {
    label: 'Administration',
    items: [{ to: '/admin', label: 'Admin Dashboard', icon: Shield, protected: true }],
  },
];

export default function MainLayout() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.pathname === '/browse') {
      const q = new URLSearchParams(location.search).get('q') || '';
      setSearchQuery(q);
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    const syncUnreadCount = () => {
      const state = loadState();
      const count = state.notifications.filter((n) => !n.read).length;
      setUnreadCount(count);
    };

    syncUnreadCount();
    window.addEventListener(STATE_CHANGE_EVENT, syncUnreadCount);
    window.addEventListener('storage', syncUnreadCount);
    return () => {
      window.removeEventListener(STATE_CHANGE_EVENT, syncUnreadCount);
      window.removeEventListener('storage', syncUnreadCount);
    };
  }, [location.pathname]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/browse?q=${encodeURIComponent(q)}` : '/browse');
  };

  const renderNavLinks = (onNavigate) => (
    <nav className="space-y-6 px-3 py-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#75636B] mb-2">
            {group.label}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#701C35] text-[#FFFFFF] shadow-sm'
                        : 'text-[#75636B] hover:bg-[#F8F0F3] hover:text-[#701C35]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#F5C542]' : 'text-current'
                          }`}
                        />
                        <span>{item.label}</span>
                      </span>
                      {item.showBadge && unreadCount > 0 && user && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            isActive
                              ? 'bg-[#F5C542] text-[#2B1720]'
                              : 'bg-[#701C35] text-[#FFFFFF]'
                          }`}
                        >
                          {unreadCount}
                        </span>
                      )}
                      {item.protected && !user && (
                        <Lock
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-[#F5C542]' : 'text-[#75636B]'
                          }`}
                          aria-label="Login required"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#2B1720] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E8DDE1] px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl text-[#701C35] hover:bg-[#F8F0F3] transition-colors cursor-pointer"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link to="/" className="flex items-center gap-2.5">
            <img src={findlyLogo} alt="Findly logo" className="w-8 h-8" />
            <div className="flex items-center">
              <span className="text-lg font-bold tracking-tight text-[#701C35]">Findly</span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 rounded-md bg-[#FFF8E5] text-[#701C35] border border-[#F5C542] text-[11px] font-semibold">
                Campus AI
              </span>
            </div>
          </Link>
        </div>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-4">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-[#75636B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lost or found items, buildings, brands..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E8DDE1] bg-[#F8F0F3]/60 text-sm text-[#2B1720] placeholder:text-[#75636B] focus:bg-[#FFFFFF] transition-colors"
            />
          </div>
        </form>

        <div className="flex items-center gap-2.5">
          <Link
            to="/report-lost"
            className="btn-primary hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-xs"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            Report Lost
          </Link>
          <Link
            to="/report-found"
            className="btn-secondary hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Report Found
          </Link>
          <Link
            to="/notifications"
            className="relative p-2 rounded-xl text-[#701C35] hover:bg-[#F8F0F3] transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && user && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#F5C542] ring-2 ring-[#701C35]" />
            )}
          </Link>
          <UserProfileMenu />
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 bg-[#FFFFFF] border-r border-[#E8DDE1]">
          <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto flex flex-col justify-between">
            {renderNavLinks()}
            <div className="p-4 m-3 rounded-2xl bg-gradient-to-br from-[#701C35] to-[#501226] text-[#FFFFFF] shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Sparkles className="w-4 h-4 text-[#F5C542]" />
                AI Matching Active
              </div>
              <p className="mt-1.5 text-[11px] text-[#F8F0F3] leading-relaxed">
                Visual & semantic campus indexing matches lost reports in real time.
              </p>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#2B1720]/40"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="relative w-72 max-w-full bg-[#FFFFFF] h-full shadow-xl overflow-y-auto z-10 border-r border-[#E8DDE1]">
              <div className="h-16 px-4 border-b border-[#E8DDE1] flex items-center justify-between">
                <span className="font-bold text-[#701C35]">Findly Navigation</span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="p-2 rounded-xl text-[#701C35] hover:bg-[#F8F0F3] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderNavLinks(() => setSidebarOpen(false))}
              {!user && (
                <div className="px-4 pb-6 pt-2 border-t border-[#E8DDE1] flex gap-2">
                  <Link
                    to="/login"
                    onClick={() => setSidebarOpen(false)}
                    className="btn-outline flex-1 text-center py-2 rounded-xl text-xs font-semibold"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setSidebarOpen(false)}
                    className="btn-primary flex-1 text-center py-2 rounded-xl text-xs font-semibold"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full bg-[#FFFFFF]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
