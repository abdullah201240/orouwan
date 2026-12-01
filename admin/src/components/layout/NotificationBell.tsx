'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Bell, 
  ShoppingBag, 
  AlertTriangle, 
  Mail, 
  Check, 
  CheckCheck, 
  Trash2, 
  ExternalLink,
  Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  subscribeToNotifications,
  Notification
} from '@/services/notifications.service';
import { useAuth } from '@/context/AuthContext';

interface FloatingToast {
  id: string;
  title: string;
  message: string;
  type: string;
}

export default function NotificationBell() {
  const { user } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState<FloatingToast[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  // Fetch initial notifications
  const fetchNotifications = async () => {
    try {
      const response = await getNotifications({ page: 1, limit: 30 });
      if (response.data) {
        setNotifications(response.data.data);
        setUnreadCount(response.data.unreadCount);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user]);

  // Subscribe to live SSE updates
  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToNotifications((newNotification) => {
      // Add to notifications list
      setNotifications((prev) => [newNotification, ...prev].slice(0, 50));
      setUnreadCount((count) => count + 1);

      // Trigger floating visual toast
      const newToast: FloatingToast = {
        id: Math.random().toString(),
        title: newNotification.title,
        message: newNotification.message,
        type: newNotification.type,
      };

      setToasts((prev) => [...prev, newToast]);

      // Play soft notification sound (enterprise grade)
      try {
        const audio = new Audio('/notification.mp3');
        audio.volume = 0.4;
        audio.play().catch(() => {});
      } catch (err) {
        // Audio play might be blocked by browser policy
      }

      // Auto dismiss toast after 5 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, 5000);
    });

    return () => {
      unsubscribe();
    };
  }, [user]);

  const handleMarkAsRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const response = await markNotificationAsRead(id);
      if (response.data) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((count) => Math.max(0, count - 1));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const response = await markAllNotificationsAsRead();
      if (response.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const response = await deleteNotification(id);
      if (response.success) {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
        const wasUnread = !notifications.find((n) => n.id === id)?.isRead;
        if (wasUnread) {
          setUnreadCount((count) => Math.max(0, count - 1));
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    setIsOpen(false);
    if (!notification.isRead) {
      try {
        await markNotificationAsRead(notification.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notification.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch (err) {
        console.error(err);
      }
    }
    if (notification.link) {
      router.push(notification.link);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_order':
        return (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-500/10 text-green-500">
            <ShoppingBag className="h-5 w-5" />
          </div>
        );
      case 'low_stock':
        return (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
            <AlertTriangle className="h-5 w-5" />
          </div>
        );
      case 'contact_message':
        return (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
            <Mail className="h-5 w-5" />
          </div>
        );
      default:
        return (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-500/10 text-zinc-500">
            <Info className="h-5 w-5" />
          </div>
        );
    }
  };

  const formatTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
      if (seconds < 60) return 'Just now';
      const minutes = Math.floor(seconds / 60);
      if (minutes < 60) return `${minutes}m ago`;
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return `${hours}h ago`;
      const days = Math.floor(hours / 24);
      if (days === 1) return 'Yesterday';
      if (days < 7) return `${days}d ago`;
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return 'Just now';
    }
  };

  return (
    <>
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative h-10 w-10 rounded-xl hover:bg-accent/50 transition-all"
          >
            <Bell className="h-5 w-5 text-muted-foreground" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground ring-2 ring-background animate-pulse">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          className="w-[380px] p-0 rounded-2xl border-border/40 shadow-2xl overflow-hidden mt-2"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 bg-accent/20">
            <DropdownMenuLabel className="p-0 font-bold text-sm">Notifications</DropdownMenuLabel>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkAllRead}
                className="h-8 px-2.5 rounded-lg text-xs hover:bg-background text-primary flex items-center gap-1.5 font-semibold"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all as read
              </Button>
            )}
          </div>

          <DropdownMenuSeparator className="opacity-50" />

          {/* List */}
          <div className="max-h-[360px] overflow-y-auto scrollbar-thin">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/25 mb-3">
                  <Bell className="h-6 w-6 text-muted-foreground/50" />
                </div>
                <p className="text-sm font-semibold text-zinc-800">All caught up!</p>
                <p className="text-xs text-muted-foreground mt-1">You have no unread notifications.</p>
              </div>
            ) : (
              <div className="divide-y divide-border/30">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => handleNotificationClick(n)}
                    className={`flex items-start gap-3 p-4 hover:bg-accent/20 cursor-pointer transition-colors relative group ${
                      !n.isRead ? 'bg-primary/5' : ''
                    }`}
                  >
                    {!n.isRead && (
                      <span className="absolute left-1.5 top-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-primary" />
                    )}

                    {getNotificationIcon(n.type)}

                    <div className="flex-1 space-y-1 pr-6">
                      <p className="text-xs font-semibold leading-none text-zinc-950 pr-4">
                        {n.title}
                      </p>
                      <p className="text-xs text-muted-foreground leading-normal break-words">
                        {n.message}
                      </p>
                      <p className="text-[10px] text-muted-foreground/75 font-medium">
                        {formatTime(n.createdAt)}
                      </p>
                    </div>

                    {/* Actions Overlay */}
                    <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                      {!n.isRead && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => handleMarkAsRead(n.id, e)}
                          className="h-6 w-6 rounded bg-background shadow hover:bg-accent/40 text-primary"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => handleDelete(n.id, e)}
                        className="h-6 w-6 rounded bg-background shadow hover:bg-destructive/10 text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Floating real-time Toasts container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            onClick={() => router.push(toast.type === 'new_order' ? '/orders' : toast.type === 'contact_message' ? '/contact-messages' : '/stock-management')}
            className="pointer-events-auto bg-background/95 border-l-4 border-l-primary backdrop-blur border border-border shadow-2xl p-4 rounded-2xl flex gap-3 cursor-pointer items-start transition-all hover:scale-[1.02] hover:-translate-y-0.5 duration-200"
            style={{
              animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
            }}
          >
            {getNotificationIcon(toast.type)}
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-zinc-950 pr-4">{toast.title}</h4>
                <ExternalLink className="h-3 w-3 text-muted-foreground opacity-60" />
              </div>
              <p className="text-xs text-muted-foreground leading-normal pr-2">
                {toast.message}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Slide In CSS Injection */}
      <style jsx global>{`
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </>
  );
}
