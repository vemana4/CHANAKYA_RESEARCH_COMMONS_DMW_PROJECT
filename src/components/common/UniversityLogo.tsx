import React from 'react';

interface UniversityLogoProps {
  variant?: 'full' | 'icon';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showSubtitle?: boolean;
}

export const UniversityLogo: React.FC<UniversityLogoProps> = ({ 
  variant = 'full', 
  size = 'md', 
  className = '',
  showSubtitle = true 
}) => {
  if (variant === 'icon') {
    const iconSizeMap = {
      sm: 'w-8 h-8',
      md: 'w-10 h-10',
      lg: 'w-12 h-12',
      xl: 'w-16 h-16',
    };

    return (
      <div className={`relative flex items-center justify-center rounded-2xl overflow-hidden p-0.5 shrink-0 ${iconSizeMap[size]} ${className}`}>
        <img
          src="/official/icons/favicon.png"
          alt="Chanakya University Emblem"
          className="w-full h-full object-contain filter drop-shadow-xs"
        />
      </div>
    );
  }

  // Full name logo lockup (Emblem + "CHANAKYA UNIVERSITY")
  const fullHeightMap = {
    sm: 'h-7',
    md: 'h-8 sm:h-9',
    lg: 'h-10 sm:h-11',
    xl: 'h-14',
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Light mode official university SVG logo */}
      <img
        src="/official/icons/chanakya-university.svg"
        alt="Chanakya University"
        className={`${fullHeightMap[size]} w-auto object-contain block dark:hidden`}
      />
      {/* Dark mode official university white SVG logo */}
      <img
        src="/official/icons/chanakya-university-white.svg"
        alt="Chanakya University"
        className={`${fullHeightMap[size]} w-auto object-contain hidden dark:block`}
      />

      {/* App Subtitle / Badge */}
      {showSubtitle && (
        <div className="flex flex-col pl-2 border-l border-chanakya-border dark:border-slate-700">
          <span className="font-serif font-bold text-xs sm:text-sm text-chanakya-navy dark:text-white leading-tight">
            Research Commons
          </span>
          <span className="text-[10px] text-chanakya-gold font-semibold uppercase tracking-wider hidden sm:block">
            Bangalore
          </span>
        </div>
      )}
    </div>
  );
};
