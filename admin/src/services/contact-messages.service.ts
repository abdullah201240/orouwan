import { apiClient } from './api';

const CONTACT_MESSAGES_ENDPOINT = '/contact-messages';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'replied' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessageQueryDto {
  page?: number;
  limit?: number;
  status?: 'unread' | 'read' | 'replied' | 'archived';
  email?: string;
  search?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'name' | 'email';
  sortOrder?: 'asc' | 'desc';
}

interface PaginatedContactMessages {
  data: ContactMessage[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ContactMessageStats {
  total: number;
  unread: number;
  read: number;
  replied: number;
  archived: number;
}

/**
 * Fetch all contact messages with pagination
 */
export async function getContactMessages(query: ContactMessageQueryDto = {}): Promise<PaginatedContactMessages> {
  const params = new URLSearchParams();
  
  if (query.status) {
    params.append('status', query.status);
  }
  if (query.email) {
    params.append('email', query.email);
  }
  if (query.search) {
    params.append('search', query.search);
  }
  if (query.page) {
    params.append('page', query.page.toString());
  }
  if (query.limit) {
    params.append('limit', query.limit.toString());
  }
  if (query.sortBy) {
    params.append('sortBy', query.sortBy);
  }
  if (query.sortOrder) {
    params.append('sortOrder', query.sortOrder);
  }

  const queryString = params.toString();
  const url = queryString ? `${CONTACT_MESSAGES_ENDPOINT}?${queryString}` : CONTACT_MESSAGES_ENDPOINT;
  
  const response = await apiClient.get<PaginatedContactMessages>(url);
  return response.data;
}

/**
 * Fetch a single contact message by ID
 */
export async function getContactMessage(id: string): Promise<ContactMessage> {
  const response = await apiClient.get<ContactMessage>(`${CONTACT_MESSAGES_ENDPOINT}/${id}`);
  return response.data;
}

/**
 * Update contact message status
 */
export async function updateContactMessageStatus(
  id: string, 
  status: 'unread' | 'read' | 'replied' | 'archived'
): Promise<ContactMessage> {
  const response = await apiClient.patch<ContactMessage>(`${CONTACT_MESSAGES_ENDPOINT}/${id}`, { status });
  return response.data;
}

/**
 * Delete a contact message
 */
export async function deleteContactMessage(id: string): Promise<void> {
  await apiClient.delete<void>(`${CONTACT_MESSAGES_ENDPOINT}/${id}`);
}

/**
 * Get contact message statistics
 */
export async function getContactMessageStats(): Promise<ContactMessageStats> {
  const response = await apiClient.get<ContactMessageStats>(`${CONTACT_MESSAGES_ENDPOINT}/stats`);
  return response.data;
}
