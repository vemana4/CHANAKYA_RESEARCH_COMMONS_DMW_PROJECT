import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { 
  LayoutDashboard, 
  Search, 
  BookMarked, 
  MessagesSquare, 
  Users, 
  Sparkles, 
  TrendingUp, 
  Bot, 
  Bell, 
  UserCircle, 
  Settings, 
  BarChart3, 
  ShieldAlert, 
  FileText, 
  ExternalLink,
  GraduationCap,
  Award,
  Microscope,
  ShieldCheck,
  FolderOpen,
  Newspaper
} from 'lucide-react';
import { UserRole } from '../../types';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { currentUser, setCurrentUser } = useAppStore();
  const navigate = useNavigate();

  const role = currentUser?.role || 'student';

  const userDashboardPath = 
    role === 'admin' ? '/admin/dashboard' :
    role === 'faculty' ? '/faculty/dashboard' :
    role === 'researcher' ? '/researcher/dashboard' : '/student/dashboard';

  const userProfilePath = 
    role === 'admin' ? '/admin/members' :
    role === 'faculty' ? '/faculty/profile' :
    role === 'researcher' ? '/researcher/profile' : '/student/profile';

  // Navigation Links based on Phase 8.2
  const standardNavItems = [
    { label: 'Dashboard', path: userDashboardPath, icon: LayoutDashboard },
    { label: 'Unified Search', path: '/search', icon: Search, badge: 'F5' },
    { label: 'Research Library', path: '/library', icon: BookMarked, badge: 'F3' },
    { label: 'Community Feed', path: '/community', icon: MessagesSquare, badge: 'F2' },
    { label: 'Member Directory', path: '/members/directory', icon: Users, badge: 'F1' },
    { label: 'Recommendations', path: '/recommendations', icon: Sparkles, badge: 'F6' },
    { label: 'Trends & Monitoring', path: '/trends', icon: TrendingUp, badge: 'F7' },
    { label: 'AI Research Assistant', path: '/assistant', icon: Bot, badge: 'F8' },
    { label: 'Notifications', path: '/notifications', icon: Bell },
    { label: 'My Research Profile', path: userProfilePath, icon: UserCircle },
    { label: 'Settings', path: '/settings/account', icon: Settings },
  ];

  const adminNavItems = [
    { label: 'Admin Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'University News & Happenings', path: '/admin/news', icon: Newspaper, badge: 'Main Page' },
    { label: 'Institutional Analytics', path: '/admin/analytics', icon: BarChart3, badge: 'F9' },
    { label: 'Member Directory & Roles', path: '/admin/members', icon: Users, badge: 'F1' },
    { label: 'Content Monitoring', path: '/admin/content', icon: ShieldAlert, badge: 'F7' },
    { label: 'Research Trends', path: '/admin/trends', icon: TrendingUp },
    { label: 'Spam & Anomaly Detection', path: '/admin/spam', icon: ShieldCheck },
    { label: 'Institutional Reports', path: '/admin/reports', icon: FileText },
    { label: 'Unified Search (Admin)', path: '/search', icon: Search },
    { label: 'AI Research Assistant', path: '/assistant', icon: Bot },
    { label: 'System Settings', path: '/settings/account', icon: Settings },
  ];

  const navItems = role === 'admin' ? adminNavItems : standardNavItems;

  const handleRoleSwitch = (newRole: UserRole) => {
    setCurrentUser(newRole);
    if (newRole === 'admin') navigate('/admin/dashboard');
    else if (newRole === 'faculty') navigate('/faculty/dashboard');
    else if (newRole === 'researcher') navigate('/researcher/dashboard');
    else navigate('/student/dashboard');
    if (onClose) onClose();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-[68px] bottom-0 left-0 w-64 bg-white dark:bg-chanakya-dark-surface border-r border-chanakya-border dark:border-chanakya-dark-border z-40 flex flex-col justify-between transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-chanakya-slate">
            {role === 'admin' ? 'Administration Workspace' : 'Scholarly Workspace'}
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                end={item.path === userDashboardPath}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-chanakya-navy text-white shadow-sm dark:bg-chanakya-gold dark:text-chanakya-navy dark:font-semibold'
                      : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white hover:bg-chanakya-soft-grey dark:hover:bg-slate-800/80'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md font-mono bg-black/10 dark:bg-white/20">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Bottom Panel: Interactive Role Switcher & Reference Link */}
        <div className="p-3 border-t border-chanakya-border dark:border-chanakya-dark-border bg-chanakya-soft-grey/40 dark:bg-chanakya-dark-surface-secondary/40">
          <div className="text-[11px] font-semibold text-chanakya-slate mb-2 flex items-center justify-between">
            <span>Quick Role Switcher</span>
            <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono">Demo Mode</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 mb-3">
            <button
              onClick={() => handleRoleSwitch('student')}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                role === 'student'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-chanakya-text dark:text-slate-300 border border-chanakya-border dark:border-slate-700 hover:border-blue-400'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Student</span>
            </button>

            <button
              onClick={() => handleRoleSwitch('faculty')}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                role === 'faculty'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-chanakya-text dark:text-slate-300 border border-chanakya-border dark:border-slate-700 hover:border-amber-400'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Faculty</span>
            </button>

            <button
              onClick={() => handleRoleSwitch('researcher')}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                role === 'researcher'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-chanakya-text dark:text-slate-300 border border-chanakya-border dark:border-slate-700 hover:border-indigo-400'
              }`}
            >
              <Microscope className="w-3.5 h-3.5" />
              <span>Researcher</span>
            </button>

            <button
              onClick={() => handleRoleSwitch('admin')}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                role === 'admin'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-chanakya-text dark:text-slate-300 border border-chanakya-border dark:border-slate-700 hover:border-rose-400'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          </div>

          <a
            href="https://chanakyauniversity.edu.in"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] text-chanakya-slate hover:text-chanakya-navy dark:hover:text-chanakya-gold hover:bg-white dark:hover:bg-slate-800 transition-colors border border-transparent hover:border-chanakya-border"
          >
            <span>chanakyauniversity.edu.in</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </aside>
    </>
  );
};
