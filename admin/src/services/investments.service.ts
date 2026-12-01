import { apiClient } from './api';

export interface Investment {
  id: number;
  name: string;
  amount: number;
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvestmentsResponse {
  investments: Investment[];
  totalAmount: number;
  count: number;
}

class InvestmentsService {
  async getInvestments(params?: {
    search?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<InvestmentsResponse> {
    const queryParams = new URLSearchParams();
    
    if (params?.search) queryParams.set('search', params.search);
    if (params?.fromDate) queryParams.set('fromDate', params.fromDate);
    if (params?.toDate) queryParams.set('toDate', params.toDate);

    const query = queryParams.toString();
    const endpoint = `/investments${query ? `?${query}` : ''}`;

    const result = await apiClient.get<InvestmentsResponse>(endpoint);
    
    if (result.success && result.data) {
      return result.data;
    }

    throw new Error(result.error || 'Failed to fetch investments');
  }

  async getInvestment(id: number): Promise<Investment | null> {
    try {
      const result = await apiClient.get<Investment>(`/investments/${id}`);
      if (result.success && result.data) {
        return result.data;
      }
      return null;
    } catch {
      return null;
    }
  }

  async createInvestment(investment: {
    name: string;
    amount: number;
    date: string;
    notes?: string;
  }): Promise<Investment> {
    const result = await apiClient.post<Investment>('/investments', investment);
    if (result.success && result.data) {
      return result.data;
    }
    throw new Error(result.error || 'Failed to create investment');
  }

  async updateInvestment(
    id: number,
    investment: {
      name?: string;
      amount?: number;
      date?: string;
      notes?: string;
    },
  ): Promise<Investment> {
    const result = await apiClient.patch<Investment>(`/investments/${id}`, investment);
    if (result.success && result.data) {
      return result.data;
    }
    throw new Error(result.error || 'Failed to update investment');
  }

  async deleteInvestment(id: number): Promise<void> {
    const result = await apiClient.delete<void>(`/investments/${id}`);
    if (result.success) {
      return;
    }
    throw new Error(result.error || 'Failed to delete investment');
  }
}

export const investmentsService = new InvestmentsService();
