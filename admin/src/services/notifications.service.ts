import { apiClient } from './api';
import { config } from '@/lib/config';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string; // "new_order" | "low_stock" | "contact_message"
  isRead: boolean;
  readAt?: string | null;
  link?: string | null;
  createdAt: string;
}

export interface PaginatedNotifications {
  data: Notification[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function getNotifications(params?: {
  page?: number;
  limit?: number;
  isRead?: string;
}): Promise<{
  data?: PaginatedNotifications;
  error?: { message: string };
}> {
  try {
    const response = await apiClient.get<PaginatedNotifications>('/notifications', params);
    return { data: response.data };
  } catch (error) {
    return {
      error: {
        message: error instanceof Error ? error.message : 'Failed to fetch notifications',
      },
    };
  }
}

export async function markNotificationAsRead(id: string): Promise<{
  data?: Notification;
  error?: { message: string };
}> {
  try {
    const response = await apiClient.patch<Notification>(`/notifications/${id}/read`);
    return { data: response.data };
  } catch (error) {
    return {
      error: {
        message: error instanceof Error ? error.message : 'Failed to mark notification as read',
      },
    };
  }
}

export async function markAllNotificationsAsRead(): Promise<{
  success: boolean;
  error?: { message: string };
}> {
  try {
    const response = await apiClient.post<{ count: number }>('/notifications/mark-all-read');
    return { success: response.success };
  } catch (error) {
    return {
      success: false,
      error: {
        message: error instanceof Error ? error.message : 'Failed to mark all notifications as read',
      },
    };
  }
}

export async function deleteNotification(id: string): Promise<{
  success: boolean;
  error?: { message: string };
}> {
  try {
    const response = await apiClient.delete<Notification>(`/notifications/${id}`);
    return { success: response.success };
  } catch (error) {
    return {
      success: false,
      error: {
        message: error instanceof Error ? error.message : 'Failed to delete notification',
      },
    };
  }
}

export function subscribeToNotifications(
  onMessage: (notification: Notification) => void,
  onError?: (error: MessageEvent) => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const sseUrl = `${config.apiUrl}/notifications/sse`;
  const eventSource = new EventSource(sseUrl, { withCredentials: true });

  eventSource.onmessage = (event) => {
    try {
      const notification = JSON.parse(event.data);
      onMessage(notification);
    } catch (err) {
      console.error('Failed to parse SSE notification message data:', err);
    }
  };

  if (onError) {
    eventSource.onerror = (error) => {
      onError(error as MessageEvent);
    };
  }

  return () => {
    eventSource.close();
  };
}
