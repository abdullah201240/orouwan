'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  LayoutDashboard,
  Package,
  Users,
  BarChart3,
  ShoppingCart,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Layers,
  HelpCircle,
  Settings,
  Trash2,
  Mail,
  UserCircle2,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  
  {
    name: 'Orders',
    icon: ShoppingCart,
    children: [
      { name: 'All Orders', href: '/orders' },
    ],
  },

  {
    name: 'Accounts',
    icon: Wallet,
    children: [
      { name: 'Dashboard', href: '/accounts/dashboard' },
      { name: 'Collections', href: '/accounts' },
      { name: 'Order Costing', href: '/accounts/costing' },
      { name: 'General Costing', href: '/accounts/general-costing' },
      { name: 'Investments', href: '/accounts/investments' },
    ],
  },

  {
    name: 'Customers',
    icon: UserCircle2,
    children: [
      { name: 'All Customers', href: '/customers' },
      { name: 'Active Carts', href: '/customers/carts' },
      { name: 'Checkout Sessions', href: '/customers/checkouts' },
    ],
  },
  
  {
    name: 'Catalog',
    icon: Package,
    children: [
      { name: 'Products', href: '/products' },
      { name: 'Categories', href: '/categories' },
      { name: 'Subcategories', href: '/subcategories' },
      { name: 'Discounts', href: '/discounts' },
      { name: 'Colors', href: '/attributes/colors' },
      { name: 'Size Charts', href: '/attributes/size-charts' },
      { name: 'Fabrics', href: '/attributes/fabrics' },
      { name: 'Hero Banners', href: '/banners' },
      { name: 'Popups', href: '/popup' },
      { name: 'Bulk Labels', href: '/products/labels/bulk' },
    ],
  },
  
    
  {
    name: 'Inventory',
    icon: Layers,
    children: [
      { name: 'Stock Overview', href: '/stock-management' },
      { name: 'SKU Scanner', href: '/inventory/scanner' },
      { name: 'Stock Movements', href: '/inventory/movements' },
    ],
  },
  
  {
    name: 'People',
    icon: Users,
    children: [
      { name: 'Employees', href: '/employees' },
      { name: 'Departments', href: '/employees/departments' },
      { name: 'Designations', href: '/employees/designations' },
    ],
  },
  
  
  
  {
    name: 'Reports',
    icon: BarChart3,
    children: [
      { name: 'Sales Reports', href: '/reports/sales' },
      { name: 'Inventory Reports', href: '/reports/inventory' },
    ],
  },
  
  {
    name: 'Settings',
    icon: Settings,
    children: [
      { name: 'Shipping Settings', href: '/shipping-settings' },
      { name: 'Trash', href: '/trash' },
    ],
  },
  
  { name: 'Contact Messages', href: '/contact-messages', icon: Mail },
];

export default function Sidebar({ onToggle, isMobileOpen, onClose }: { 
  onToggle?: (collapsed: boolean) => void;
  isMobileOpen?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebar-collapsed');
      if (saved !== null) {
        return saved === 'true';
      }
    }
    return false;
  });
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const isInitialized = useRef(false);

  // Notify parent when isCollapsed changes after initialization
  useEffect(() => {
    if (isInitialized.current && onToggle) {
      onToggle(isCollapsed);
    }
    isInitialized.current = true;
  }, [isCollapsed, onToggle]);

  const toggleSidebar = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    if (onToggle) onToggle(newState);
    localStorage.setItem('sidebar-collapsed', String(newState));
  };

  const toggleSection = (name: string) => {
    if (isCollapsed) {
      toggleSidebar();
      setExpandedSections([name]);
      return;
    }
    setExpandedSections(prev => 
      prev.includes(name) 
        ? prev.filter(item => item !== name)
        : [...prev, name]
    );
  };

  // Auto-expand section based on current pathname
  useEffect(() => {
    const activeSection = navigation.find(item => 
      'children' in item && item.children?.some(child => 
        pathname === child.href || pathname.startsWith(child.href + '/')
      )
    );
    if (activeSection && !isCollapsed) {
      // Use requestAnimationFrame to defer state update outside of render cycle
      requestAnimationFrame(() => {
        setExpandedSections(prev => {
          if (prev.includes(activeSection.name)) return prev;
          return [...prev, activeSection.name];
        });
      });
    }
  }, [pathname, isCollapsed]);

  const filteredNavigation = navigation;

  // Logout is now handled by Header component
  // This function is kept for backward compatibility but not used
  const handleLogout = () => {
    document.cookie = 'admin-auth=; path=/; max-age=0';
    router.push('/login');
    router.refresh();
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}

      <aside 
        className={clsx(
          'fixed inset-y-0 left-0 z-50 flex flex-col bg-card border-r border-border/50 transition-all duration-300 ease-in-out',
          'lg:z-40',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          isCollapsed ? 'w-20' : 'w-64'
        )}
      >
        {/* Brand Logo */}
        <div className={clsx(
          "flex h-16 items-center border-b border-border/40 px-4",
          isCollapsed ? "justify-center" : "justify-between"
        )}>
          {!isCollapsed && (
            <Link href="/dashboard" className="flex items-center gap-3 overflow-hidden">
              <div className="relative h-40 w-40 shrink-0">
                <Image
                  src="/Logo-01.png"
                  alt="Orouwan Logo"
                  fill
                  className="object-contain"
                  priority
                />
              </div>
              
            </Link>
          )}
          {isCollapsed && (
            <div className="relative h-12 w-12 shrink-0">
              <Image
                src="/Logo-01.png"
                alt="Orouwan Logo"
                fill
                className="object-contain"
                priority
              />
            </div>
          )}
          {!isCollapsed && (
            <Button variant="ghost" size="icon" onClick={toggleSidebar} className="h-8 w-8 text-muted-foreground hover:text-foreground">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
          {isCollapsed && (
           <Button variant="ghost" size="icon" onClick={toggleSidebar} className="absolute -right-4 top-20 h-8 w-8 rounded-full border bg-background text-muted-foreground shadow-sm hover:text-foreground lg:flex hidden">
              <ChevronRight className="h-4 w-4" />
           </Button>
          )}
        </div>

        {/* Navigation Content */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-4">
          {/* Main Group */}
          <div className="space-y-1">
            {filteredNavigation.map((item) => {
              const hasChildren = 'children' in item && item.children;
              const isExpanded = expandedSections.includes(item.name);
              const isActive = pathname === item.href || (hasChildren && item.children?.some(c => pathname === c.href));

              if (hasChildren) {
                return (
                  <div key={item.name} className="space-y-1">
                    <button
                      onClick={() => toggleSection(item.name)}
                      className={clsx(
                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group",
                        isActive ? "text-primary bg-primary/5" : "text-muted-foreground hover:text-foreground hover:bg-accent"
                      )}
                    >
                      <item.icon className={clsx("h-5 w-5 shrink-0", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                      {!isCollapsed && (
                        <>
                          <span className="flex-1 text-left">{item.name}</span>
                          {isExpanded ? <ChevronUp className="h-4 w-4 opacity-50" /> : <ChevronDown className="h-4 w-4 opacity-50" />}
                        </>
                      )}
                    </button>
                    {!isCollapsed && isExpanded && (
                      <div className="ml-9 space-y-1 py-1 border-l border-border/50">
                        {item.children?.map(child => (
                          <Link
                            key={child.name}
                            href={child.href}
                            onClick={onClose}
                            className={clsx(
                              "block px-4 py-2 text-sm font-medium transition-colors rounded-r-lg",
                              pathname === child.href ? "text-primary border-l-2 border-primary bg-primary/5 -ml-px" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                            )}
                          >
                            {child.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.name}
                  href={item.href || '#'}
                  onClick={onClose}
                  className={clsx(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group",
                    pathname === item.href ? "text-primary bg-primary/5" : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                >
                  <item.icon className={clsx("h-5 w-5 shrink-0", pathname === item.href ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                  {!isCollapsed && <span>{item.name}</span>}
                  {isCollapsed && (
                    <div className="fixed left-20 ml-2 px-2 py-1 bg-popover text-popover-foreground text-xs rounded border opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                      {item.name}
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Footer actions */}
        <div className="p-3 border-t border-border/40 space-y-1">
          <button 
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-all group"
          >
            <HelpCircle className="h-5 w-5 shrink-0" />
            {!isCollapsed && <span>Support</span>}
          </button>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 transition-all group"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!isCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
