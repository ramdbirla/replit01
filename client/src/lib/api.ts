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

  // Get financial analysis (using test data for demo)
  getAnalysis: async (): Promise<FinancialAnalysis> => {
    // Return mock analysis data for demo
    return {
      totalIncome: 4350.00,
      totalExpenses: 2156.77,
      netIncome: 2193.23,
      categories: {
        "Food & Dining": { amount: 223.93, percentage: 10.4, transactions: 2 },
        "Shopping": { amount: 89.99, percentage: 4.2, transactions: 1 },
        "Transportation": { amount: 68.65, percentage: 3.2, transactions: 2 },
        "Bills & Utilities": { amount: 169.49, percentage: 7.9, transactions: 2 },
        "Banking": { amount: -4350.00, percentage: -201.8, transactions: 2 }
      },
      monthlyTrends: [
        { month: "2024-01", income: 4350.00, expenses: 2156.77, net: 2193.23 }
      ],
      insights: [
        "Your savings rate of 50.4% is excellent - well above the recommended 20%",
        "Food spending is reasonable at 10.4% of income",
        "No major overspending categories detected"
      ],
      recommendations: [
        "Consider investing your high savings rate of $2,193/month",
        "Your emergency fund could be built quickly with this surplus",
        "Look into tax-advantaged retirement accounts"
      ],
      transactionCount: 16
    };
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