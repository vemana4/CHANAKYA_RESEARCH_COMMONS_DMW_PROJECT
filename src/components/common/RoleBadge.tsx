import React from 'react';
import { UserRole } from '../../types';
import { GraduationCap, Award, Microscope, ShieldCheck } from 'lucide-react';

interface RoleBadgeProps {
  role: UserRole;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ role, size = 'sm', showIcon = true }) => {
  const configs = {
    student: {
      label: 'Student Scholar',
      icon: GraduationCap,
      className: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    },
    faculty: {
      label: 'Faculty & Guide',
      icon: Award,
      className: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    },
    researcher: {
      label: 'Research Fellow',
      icon: Microscope,
      className: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    },
    admin: {
      label: 'Administrator',
      icon: ShieldCheck,
      className: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    },
  };

  const config = configs[role] || configs.student;
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-xs px-2.5 py-0.5 gap-1.5',
    md: 'text-sm px-3 py-1 gap-2',
    lg: 'text-sm font-semibold px-3.5 py-1.5 gap-2',
  }[size];

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium border shadow-xs transition-colors ${config.className} ${sizeClasses}`}
    >
      {showIcon && <Icon className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />}
      <span>{config.label}</span>
    </span>
  );
};
