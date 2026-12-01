'use client';

import { Menu, Moon, Sun, Search, Command, Settings, LogOut } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import NotificationBell from './NotificationBell';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getImageUrl } from '@/lib/utils';

interface HeaderProps {
  onMobileMenuToggle: () => void;
}

export default function Header({ onMobileMenuToggle }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const displayName = user?.name || 'User';
  const displayEmail = user?.email || 'user@example.com';

  return (
    <header className="sticky top-0 z-30 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-backdrop-filter:bg-background/60">
      <div className="flex h-16 items-center justify-between px-4 lg:px-8">
        {/* Mobile & Left Section */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-10 w-10 text-muted-foreground"
            onClick={onMobileMenuToggle}
          >
            <Menu className="h-5 w-5" />
          </Button>

          {/* Search Bar - Premium Style */}
          <div className="hidden md:flex items-center gap-2 group max-w-md w-full">
            <div className="relative w-full group">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
              <Input
                type="search"
                placeholder="Search anything..."
                className="pl-10 pr-12 bg-accent/30 border-transparent transition-all focus:bg-background focus:border-primary/20 w-64 lg:w-80 h-10 rounded-xl"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 px-1.5 py-0.5 rounded border bg-background text-[10px] font-medium text-muted-foreground opacity-60">
                <Command className="h-2.5 w-2.5" />
                <span>K</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-2 lg:gap-4">
          {/* Theme Settings (optional label could be added) */}
          <div className="flex items-center rounded-xl bg-accent/30 p-1">
             <Button
                variant={theme === 'light' ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => theme !== 'light' && toggleTheme()}
                className="h-8 w-8 rounded-lg"
              >
                <Sun className="h-4 w-4" />
              </Button>
              <Button
                variant={theme === 'dark' ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => theme !== 'dark' && toggleTheme()}
                className="h-8 w-8 rounded-lg"
              >
                <Moon className="h-4 w-4" />
              </Button>
          </div>

          <div className="w-px h-6 bg-border/50 mx-1 hidden sm:block" />

          <NotificationBell />

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-10 gap-3 px-2 lg:pl-2 lg:pr-4 rounded-xl hover:bg-accent/50 group">
                <Avatar className="h-8 w-8 ring-2 ring-primary/10 transition-all group-hover:ring-primary/20">
                  <AvatarImage src={getImageUrl(user?.image || user?.imageKitId)} />
                  <AvatarFallback className="bg-primary/5 text-primary text-xs font-bold">
                    {getInitials(displayName)}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden lg:flex flex-col items-start text-left">
                  <span className="text-sm font-semibold leading-none">{displayName}</span>
                  <span className="text-[10px] text-muted-foreground mt-1">Employee</span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 mt-2 p-2 rounded-2xl shadow-2xl border-border/40">
              <DropdownMenuLabel className="font-normal p-2">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{displayName}</p>
                  <p className="text-xs leading-none text-muted-foreground mt-1">{displayEmail}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="opacity-50" />
              <div className="space-y-1">
                <DropdownMenuItem className="rounded-lg cursor-pointer gap-2" onClick={() => router.push('/profile')}>
                  <Settings className="h-4 w-4" />
                  Profile
                </DropdownMenuItem>
              </div>
              <DropdownMenuSeparator className="opacity-50" />
              <DropdownMenuItem 
                className="text-destructive rounded-lg cursor-pointer focus:bg-destructive/10 focus:text-destructive gap-2" 
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
