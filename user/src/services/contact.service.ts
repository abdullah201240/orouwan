import { apiPost } from "@/lib/api-client";

export interface CreateContactMessageDto {
  name: string;
  email: string;
  subject: string;
  message: string;
}

/**
 * Submit a contact message
 */
export async function submitContactMessage(data: CreateContactMessageDto): Promise<void> {
  await apiPost<void>("/contact-messages", data);
}
