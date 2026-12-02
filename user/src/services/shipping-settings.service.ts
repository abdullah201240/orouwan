import { apiGet } from '@/lib/api-client';

export interface ShippingSettings {
  id: string;
  freeShippingThreshold: number;
  dhakaRate: number;
  subDhakaRate: number;
  outsideDhakaRate: number;
  isFreeShippingEnabled: boolean;
  freeShippingOrderLimit?: number;
  isFirstOrderFreeShippingEnabled?: boolean;
  currentOrderCount?: number;
  isEligibleForFirstOrderFreeShipping?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function getShippingSettings(
  email?: string,
  userId?: string
): Promise<{
  data?: ShippingSettings;
  error?: { message: string };
}> {
  try {
    const params = new URLSearchParams();
    if (email) params.append('email', email);
    if (userId) params.append('userId', userId);
    const queryString = params.toString();
    const url = queryString ? `/shipping-settings?${queryString}` : '/shipping-settings';
    const isPersonalized = Boolean(email || userId);
    const response = await apiGet<ShippingSettings>(
      url,
      isPersonalized ? { cache: 'no-store' } : { next: { revalidate: 300, tags: ['shipping-settings'] } },
    );
    return { data: response };
  } catch (error) {
    return {
      error: {
        message: error instanceof Error ? error.message : 'Failed to fetch shipping settings',
      },
    };
  }
}

