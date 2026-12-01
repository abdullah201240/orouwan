import { apiClient } from './api';

export interface Costing {
  id: number;
  name: string;
  amount: number;
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CostingsResponse {
  costings: Costing[];
  totalAmount: number;
  count: number;
}

class CostingsService {
  async getCostings(params?: {
    search?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<CostingsResponse> {
    const queryParams = new URLSearchParams();
    
    if (params?.search) queryParams.set('search', params.search);
    if (params?.fromDate) queryParams.set('fromDate', params.fromDate);
    if (params?.toDate) queryParams.set('toDate', params.toDate);

    const query = queryParams.toString();
    const endpoint = `/costings${query ? `?${query}` : ''}`;

    const result = await apiClient.get<CostingsResponse>(endpoint);
    
    if (result.success && result.data) {
      return result.data;
    }

    throw new Error(result.error || 'Failed to fetch costings');
  }

  async getCosting(id: number): Promise<Costing | null> {
    try {
      const result = await apiClient.get<Costing>(`/costings/${id}`);
      if (result.success && result.data) {
        return result.data;
      }
      return null;
    } catch {
      return null;
    }
  }

  async createCosting(costing: {
    name: string;
    amount: number;
    date: string;
    notes?: string;
  }): Promise<Costing> {
    const result = await apiClient.post<Costing>('/costings', costing);
    if (result.success && result.data) {
      return result.data;
    }
    throw new Error(result.error || 'Failed to create costing');
  }

  async updateCosting(
    id: number,
    costing: {
      name?: string;
      amount?: number;
      date?: string;
      notes?: string;
    },
  ): Promise<Costing> {
    const result = await apiClient.patch<Costing>(`/costings/${id}`, costing);
    if (result.success && result.data) {
      return result.data;
    }
    throw new Error(result.error || 'Failed to update costing');
  }

  async deleteCosting(id: number): Promise<void> {
    const result = await apiClient.delete<void>(`/costings/${id}`);
    if (result.success) {
      return;
    }
    throw new Error(result.error || 'Failed to delete costing');
  }

  async getAccountsOverview(): Promise<AccountsOverviewResponse> {
    const result = await apiClient.get<AccountsOverviewResponse>('/costings/dashboard/overview');
    if (result.success && result.data) {
      return result.data;
    }
    throw new Error(result.error || 'Failed to fetch accounts overview');
  }
}

export interface AccountsOverviewResponse {
  financials: {
    totalReceivables: number;
    totalReceived: number;
    totalDues: number;
  };
  orderCosting: {
    productCost: number;
    marketingCost: number;
    shippingCost: number;
    otherCosts: number;
    total: number;
  };
  generalCosting: {
    total: number;
  };
  investments: {
    total: number;
  };
  summary: {
    totalCostings: number;
    grossProfit: number;
    netProfit: number;
    balance: number;
  };
}

export const costingsService = new CostingsService();
