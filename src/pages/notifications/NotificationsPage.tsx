import React from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { 
  Bell, 
  Check, 
  CheckCheck, 
  BookOpen, 
  MessageSquare, 
  Users, 
  TrendingUp, 
  ExternalLink 
} from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAppStore();

  const getIcon = (type: string) => {
    switch (type) {
      case 'paper': return <BookOpen className="w-4 h-4 text-chanakya-gold" />;
      case 'discussion': return <MessageSquare className="w-4 h-4 text-chanakya-blue" />;
      case 'follow': return <Users className="w-4 h-4 text-emerald-600" />;
      default: return <TrendingUp className="w-4 h-4 text-indigo-500" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
            Scholarly Notification Centre
          </h1>
          <p className="text-xs text-chanakya-slate">
            Activity updates on paper recommendations, peer review replies, and following scholars.
          </p>
        </div>

        <button
          onClick={markAllNotificationsRead}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-slate-700 text-chanakya-navy dark:text-white hover:bg-chanakya-soft-grey shadow-xs shrink-0"
        >
          <CheckCheck className="w-3.5 h-3.5" />
          <span>Mark all as read</span>
        </button>
      </div>

      <div className="space-y-3">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
              !n.isRead
                ? 'bg-blue-50/50 dark:bg-blue-950/30 border-blue-200/80 dark:border-blue-900 shadow-xs'
                : 'bg-white dark:bg-chanakya-dark-surface border-chanakya-border dark:border-chanakya-dark-border'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 shadow-xs shrink-0">
                {getIcon(n.type)}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-xs sm:text-sm text-chanakya-navy dark:text-white">
                    {n.title}
                  </h3>
                  {!n.isRead && (
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                  )}
                </div>
                <p className="text-xs text-chanakya-slate leading-relaxed">
                  {n.description}
                </p>
                <span className="text-[10px] text-chanakya-slate font-mono block pt-0.5">
                  {n.timestamp}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {n.link && (
                <Link
                  to={n.link}
                  onClick={() => markNotificationRead(n.id)}
                  className="px-3 py-1 rounded-lg text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy"
                >
                  View
                </Link>
              )}
              {!n.isRead && (
                <button
                  onClick={() => markNotificationRead(n.id)}
                  className="p-1 rounded text-chanakya-slate hover:text-emerald-600"
                  title="Mark read"
                >
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
