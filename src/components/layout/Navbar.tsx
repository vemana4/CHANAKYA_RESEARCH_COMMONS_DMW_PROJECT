import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { RoleBadge } from '../common/RoleBadge';
import { 
  Search, 
  Bell, 
  Sun, 
  Moon, 
  Menu, 
  X, 
  LogOut, 
  User, 
  Settings, 
  ChevronDown, 
  BookOpen, 
  Sparkles,
  Users,
  CheckCircle2
} from 'lucide-react';
import { UserRole } from '../../types';

interface NavbarProps {
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar, isSidebarOpen }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { 
    currentUser, 
    setCurrentUser, 
    theme, 
    toggleTheme, 
    notifications, 
    markNotificationRead,
    markAllNotificationsRead 
  } = useAppStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleRoleSwitch = (role: UserRole) => {
    setCurrentUser(role);
    setShowRoleMenu(false);
    // Navigate to role-specific dashboard
    if (role === 'admin') navigate('/admin/dashboard');
    else if (role === 'faculty') navigate('/faculty/dashboard');
    else if (role === 'researcher') navigate('/researcher/dashboard');
    else navigate('/student/dashboard');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setShowUserMenu(false);
    navigate('/auth');
  };

  return (
    <header className="sticky top-0 z-40 w-full h-[68px] bg-white/90 dark:bg-chanakya-dark-surface/90 backdrop-blur-md border-b border-chanakya-border dark:border-chanakya-dark-border transition-colors">
      <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        
        {/* Left: Hamburger & Brand */}
        <div className="flex items-center gap-3">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="p-2 -ml-2 rounded-lg text-chanakya-slate hover:text-chanakya-navy hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}

          <Link to="/" className="flex items-center gap-2.5 group">
            {/* Chanakya University Emblem */}
            <div className="w-10 h-10 rounded-xl bg-chanakya-navy flex items-center justify-center text-white shadow-md shadow-chanakya-navy/20 group-hover:bg-chanakya-navy-light transition-all">
              <span className="font-serif font-bold text-lg text-chanakya-gold">CU</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wider font-semibold text-chanakya-gold font-sans">
                Chanakya University
              </span>
              <span className="font-serif font-bold text-sm sm:text-base text-chanakya-navy dark:text-white leading-tight">
                Research Commons
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Global Search Bar */}
        <form 
          onSubmit={handleSearchSubmit}
          className="hidden md:flex items-center flex-1 max-w-md mx-4 relative"
        >
          <Search className="w-4 h-4 absolute left-3.5 text-chanakya-slate pointer-events-none" />
          <input
            type="text"
            placeholder="Search papers, faculty, topics, DOIs, discussions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-20 py-2 text-sm bg-chanakya-soft-grey dark:bg-chanakya-dark-surface-secondary border border-transparent focus:border-chanakya-blue dark:focus:border-chanakya-gold rounded-full text-chanakya-text dark:text-chanakya-dark-text placeholder:text-chanakya-slate focus:outline-none transition-all shadow-inner"
          />
          <button
            type="submit"
            className="absolute right-1.5 px-2.5 py-1 text-xs font-medium text-white bg-chanakya-navy hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:hover:bg-chanakya-gold-hover rounded-full transition-colors"
          >
            Search
          </button>
        </form>

        {/* Right: Actions & Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* Quick Role Switcher Pill (Great for reviewer demonstration) */}
          {currentUser && (
            <div className="relative">
              <button
                onClick={() => setShowRoleMenu(!showRoleMenu)}
                className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-chanakya-border dark:border-chanakya-dark-border bg-chanakya-soft-grey/60 dark:bg-slate-800/80 hover:bg-chanakya-soft-grey text-xs font-medium text-chanakya-text dark:text-chanakya-dark-text transition-colors"
                title="Switch demo persona"
              >
                <RoleBadge role={currentUser.role} size="sm" />
                <ChevronDown className="w-3.5 h-3.5 text-chanakya-slate" />
              </button>

              {showRoleMenu && (
                <div 
                  className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border shadow-xl py-2 z-50 animate-fade-in"
                  onMouseLeave={() => setShowRoleMenu(false)}
                >
                  <div className="px-3 py-1.5 border-b border-chanakya-border/60 dark:border-chanakya-dark-border/60">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-chanakya-slate">
                      Select Demo Role
                    </p>
                  </div>
                  {(['student', 'faculty', 'researcher', 'admin'] as UserRole[]).map((role) => (
                    <button
                      key={role}
                      onClick={() => handleRoleSwitch(role)}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-chanakya-soft-grey dark:hover:bg-slate-800/80 transition-colors ${
                        currentUser.role === role ? 'font-semibold text-chanakya-blue dark:text-chanakya-gold' : 'text-chanakya-text dark:text-chanakya-dark-text'
                      }`}
                    >
                      <RoleBadge role={role} size="sm" />
                      {currentUser.role === role && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* AI Assistant Quick Pill */}
          <Link
            to="/assistant"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full bg-gradient-to-r from-chanakya-navy to-chanakya-blue text-white shadow-xs hover:shadow-md transition-all group"
          >
            <Sparkles className="w-3.5 h-3.5 text-chanakya-gold group-hover:rotate-12 transition-transform" />
            <span className="hidden sm:inline">Research AI</span>
          </Link>

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-chanakya-slate hover:text-chanakya-navy dark:hover:text-chanakya-gold hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors"
            aria-label="Toggle theme"
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
          </button>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 rounded-lg relative text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              )}
            </button>

            {showNotifications && (
              <div 
                className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border shadow-2xl py-3 z-50 animate-fade-in"
                onMouseLeave={() => setShowNotifications(false)}
              >
                <div className="px-4 pb-2 border-b border-chanakya-border dark:border-chanakya-dark-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-chanakya-navy dark:text-white">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="text-[10px] bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 px-2 py-0.5 rounded-full font-bold">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-xs text-chanakya-blue dark:text-chanakya-gold hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-chanakya-border/40 dark:divide-chanakya-dark-border/40">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        markNotificationRead(n.id);
                        if (n.link) {
                          navigate(n.link);
                          setShowNotifications(false);
                        }
                      }}
                      className={`p-3.5 hover:bg-chanakya-soft-grey/60 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${
                        !n.isRead ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-chanakya-navy dark:text-white">
                          {n.title}
                        </p>
                        <span className="text-[10px] text-chanakya-slate whitespace-nowrap">
                          {n.timestamp}
                        </span>
                      </div>
                      <p className="text-xs text-chanakya-slate mt-1 line-clamp-2">
                        {n.description}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-2 px-3 border-t border-chanakya-border dark:border-chanakya-dark-border text-center">
                  <Link
                    to="/notifications"
                    onClick={() => setShowNotifications(false)}
                    className="text-xs font-medium text-chanakya-navy dark:text-chanakya-gold hover:underline"
                  >
                    View all platform notifications →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Dropdown or Sign In */}
          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-chanakya-gold/50 transition-all"
                aria-label="User profile menu"
              >
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-8 h-8 rounded-full object-cover border border-chanakya-border dark:border-chanakya-dark-border"
                />
              </button>

              {showUserMenu && (
                <div 
                  className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border shadow-2xl py-2 z-50 animate-fade-in"
                  onMouseLeave={() => setShowUserMenu(false)}
                >
                  <div className="px-4 py-3 border-b border-chanakya-border dark:border-chanakya-dark-border">
                    <p className="font-semibold text-sm text-chanakya-navy dark:text-white truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-xs text-chanakya-slate truncate">{currentUser.email}</p>
                    <div className="mt-2">
                      <RoleBadge role={currentUser.role} size="sm" />
                    </div>
                  </div>

                  <div className="py-1">
                    <Link
                      to={
                        currentUser.role === 'admin'
                          ? '/admin/dashboard'
                          : currentUser.role === 'faculty'
                          ? '/faculty/dashboard'
                          : currentUser.role === 'researcher'
                          ? '/researcher/dashboard'
                          : '/student/dashboard'
                      }
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-chanakya-text dark:text-chanakya-dark-text hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors"
                    >
                      <User className="w-4 h-4 text-chanakya-slate" />
                      Dashboard
                    </Link>

                    <Link
                      to={
                        currentUser.role === 'admin'
                          ? '/admin/members'
                          : currentUser.role === 'faculty'
                          ? '/faculty/profile'
                          : currentUser.role === 'researcher'
                          ? '/researcher/profile'
                          : '/student/profile'
                      }
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-chanakya-text dark:text-chanakya-dark-text hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors"
                    >
                      <BookOpen className="w-4 h-4 text-chanakya-slate" />
                      Profile & Publications
                    </Link>

                    <Link
                      to="/settings/account"
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-chanakya-text dark:text-chanakya-dark-text hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors"
                    >
                      <Settings className="w-4 h-4 text-chanakya-slate" />
                      Settings & Preferences
                    </Link>
                  </div>

                  <div className="pt-1 border-t border-chanakya-border dark:border-chanakya-dark-border">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/auth"
              className="px-4 py-2 text-xs font-semibold text-white bg-chanakya-navy hover:bg-chanakya-navy-light rounded-xl transition-all shadow-sm"
            >
              Sign In
            </Link>
          )}

        </div>
      </div>
    </header>
  );
};
