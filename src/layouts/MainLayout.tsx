import React, { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { Sidebar } from '../components/layout/Sidebar';
import { Footer } from '../components/layout/Footer';
import { useAppStore } from '../stores/useAppStore';

export const MainLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { currentUser } = useAppStore();
  const location = useLocation();

  const protectedPrefixes = ['/student', '/faculty', '/researcher', '/admin'];
  const isProtectedRoute = protectedPrefixes.some((prefix) => location.pathname.startsWith(prefix));

  if (!currentUser && isProtectedRoute) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-chanakya-ivory dark:bg-chanakya-dark-bg text-chanakya-text dark:text-chanakya-dark-text transition-colors">
      <Navbar
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        isSidebarOpen={isSidebarOpen}
      />

      <div className="flex-1 flex">
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        {/* Main Content Area */}
        <main className="flex-1 lg:pl-64 flex flex-col min-w-0">
          <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in">
            <Outlet />
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
};
