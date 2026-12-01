'use client';

import { useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { clsx } from 'clsx';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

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
