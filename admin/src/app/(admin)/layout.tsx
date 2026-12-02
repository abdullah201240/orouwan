'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useAuth } from '@/context/AuthContext';
import { clsx } from 'clsx';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading, user } = useAuth();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (!isLoading && isAuthenticated && user?.mustChangePassword && pathname !== '/profile') {
      router.replace('/profile?changePassword=true');
    }
  }, [isLoading, isAuthenticated, user?.mustChangePassword, pathname, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="relative flex min-h-screen bg-background text-foreground selection:bg-primary/10">
      {/* Sidebar - Remains mounted across page transitions */}
      <Sidebar 
        onToggle={setIsSidebarCollapsed}
        isMobileOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div 
        className={clsx(
          'flex flex-col flex-1 min-h-screen min-w-0 overflow-x-hidden transition-all duration-300 ease-in-out',
          isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'
        )}
      >
        <Header onMobileMenuToggle={() => setIsMobileMenuOpen(!isMobileMenuOpen)} />
        
        <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 lg:p-8">
          {/* Transition wrapper could be added here for world-class feel */}
          <div className="animate-in fade-in duration-500">
            {children}
          </div>
        </main>

        <Footer />
      </div>
    </div>
  );
}
