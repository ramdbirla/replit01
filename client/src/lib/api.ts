// API functions for communicating with backend
import { queryClient } from './queryClient';

export interface UploadResult {
  success: boolean;
  summary: {
    totalRows: number;
    validTransactions: number;
    errorCount: number;
  };
  errors: string[];
  analysis: any;
  transactionCount: number;
}

export interface ChatResponse {
  response: string;
  conversationId?: string;
  hasTransactionData?: boolean;
  transactionCount?: number;
  analysis?: FinancialAnalysis;
  testMode?: boolean;
}

export interface ConsentStatus {
  hasValidConsent: boolean;
  currentVersion: string;
  userConsentVersion?: string;
  consentTimestamp?: Date;
}

export interface ConsentResponse {
  success: boolean;
  consentVersion: string;
  timestamp?: Date;
  message?: string;
}

export interface FinancialAnalysis {
  totalIncome: number;
  totalExpenses: number;
  netIncome: number;
  categories: {
    [key: string]: {
      amount: number;
      percentage: number;
      transactions: number;
    };
  };
  monthlyTrends: {
    month: string;
    income: number;
    expenses: number;
    net: number;
  }[];
  insights: string[];
  recommendations: string[];
  transactionCount?: number;
}

export const api = {
  // Upload CSV file (using test endpoint for demo)
  uploadCSV: async (file: File): Promise<UploadResult> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/test-upload-csv', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to upload CSV');
    }

    return response.json();
  },

  // Get financial analysis from backend (using test endpoint)
  getAnalysis: async (): Promise<FinancialAnalysis> => {
    const response = await fetch('/api/test-analysis');
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to fetch analysis');
    }
    
    return response.json();
  },

  // Send chat message (using test endpoint for demo)
  sendChatMessage: async (message: string): Promise<ChatResponse> => {
    const response = await fetch('/api/test-chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to send message');
    }

    return response.json();
  },

  // Get budget recommendations
  getBudgetRecommendations: async () => {
    const response = await fetch('/api/budget-recommendations');
    
    if (!response.ok) {
      throw new Error('Failed to fetch budget recommendations');
    }

    return response.json();
  },

  // Get transactions
  getTransactions: async (options?: { 
    startDate?: string; 
    endDate?: string; 
    limit?: number; 
  }) => {
    const params = new URLSearchParams();
    if (options?.startDate) params.append('startDate', options.startDate);
    if (options?.endDate) params.append('endDate', options.endDate);
    if (options?.limit) params.append('limit', options.limit.toString());

    const response = await fetch(`/api/transactions?${params}`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch transactions');
    }

    return response.json();
  },

  // Consent management
  getConsentStatus: async (): Promise<ConsentStatus> => {
    const response = await fetch('/api/consent/status');
    
    if (!response.ok) {
      throw new Error('Failed to fetch consent status');
    }

    return response.json();
  },

  acceptConsent: async (): Promise<ConsentResponse> => {
    const response = await fetch('/api/consent/accept', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to accept consent');
    }

    return response.json();
  },

  declineConsent: async (): Promise<ConsentResponse> => {
    const response = await fetch('/api/consent/decline', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to decline consent');
    }

    return response.json();
  },
};