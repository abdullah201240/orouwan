import { apiClient } from './api';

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

export async function getShippingSettings(): Promise<{
  data?: ShippingSettings;
  error?: { message: string };
}> {
  try {
    const response = await apiClient.get<ShippingSettings>('/shipping-settings');
    if (!response.success) {
      return { error: { message: response.error || 'Failed to fetch shipping settings' } };
    }
    return { data: response.data };
  } catch (error) {
    return {
      error: {
        message: error instanceof Error ? error.message : 'Failed to fetch shipping settings',
      },
    };
  }
}

export async function updateShippingSettings(
  data: Partial<ShippingSettings>
): Promise<{
  data?: ShippingSettings;
  error?: { message: string };
}> {
  try {
    const response = await apiClient.put<ShippingSettings>('/shipping-settings', data);
    if (!response.success) {
      return { error: { message: response.error || 'Failed to update shipping settings' } };
    }
    return { data: response.data };
  } catch (error) {
    return {
      error: {
        message: error instanceof Error ? error.message : 'Failed to update shipping settings',
      },
    };
  }
}
