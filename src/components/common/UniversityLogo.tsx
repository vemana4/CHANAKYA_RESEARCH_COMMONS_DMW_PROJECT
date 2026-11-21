import React from 'react';

interface UniversityLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const UniversityLogo: React.FC<UniversityLogoProps> = ({ size = 'md', className = '' }) => {
  const sizeMap = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  return (
    <div className={`relative flex items-center justify-center rounded-2xl overflow-hidden bg-amber-500/10 shadow-sm border border-amber-500/20 p-0.5 shrink-0 ${sizeMap[size]} ${className}`}>
      <img
        src="/chanakya-logo.png"
        alt="Chanakya University Emblem"
        className="w-full h-full object-contain filter drop-shadow-xs"
      />
    </div>
  );
};
