import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, WifiOff, Home } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6 text-center animate-fade-in">
      <div className="max-w-md space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-chanakya-soft-grey text-chanakya-navy dark:bg-slate-800 dark:text-chanakya-gold mx-auto flex items-center justify-center">
          <FileQuestion className="w-8 h-8" />
        </div>
        <h1 className="font-serif font-bold text-3xl text-chanakya-navy dark:text-white">
          404 — Page Not Found
        </h1>
        <p className="text-xs text-chanakya-slate leading-relaxed">
          The requested scholarly repository address or route does not exist. It may have been archived or moved to another university track.
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light inline-flex items-center gap-2 shadow-sm"
          >
            <Home className="w-4 h-4" />
            <span>Return to Commons Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export const OfflinePage: React.FC = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6 text-center animate-fade-in">
      <div className="max-w-md space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 mx-auto flex items-center justify-center">
          <WifiOff className="w-8 h-8" />
        </div>
        <h1 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
          Offline Mode
        </h1>
        <p className="text-xs text-chanakya-slate leading-relaxed">
          You are currently offline. Your cached local papers and saved collections remain accessible from browser storage.
        </p>
        <div className="pt-2">
          <Link
            to="/library"
            className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light inline-flex items-center gap-2"
          >
            <span>Open Saved Library</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
