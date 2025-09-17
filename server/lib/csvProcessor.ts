import Papa from 'papaparse';
import type { InsertTransaction } from '@shared/schema';

export interface CSVRow {
  [key: string]: string;
}

export interface ProcessCSVResult {
  transactions: InsertTransaction[];
  errors: string[];
  summary: {
    totalRows: number;
    validTransactions: number;
    errorCount: number;
  };
}

// Common CSV formats for different banks
const BANK_FORMATS = {
  // Generic format
  generic: {
    date: ['date', 'transaction date', 'posted date'],
    description: ['description', 'merchant', 'payee', 'transaction description'],
    amount: ['amount', 'transaction amount', 'debit amount', 'credit amount'],
    balance: ['balance', 'account balance', 'running balance'],
    type: ['type', 'transaction type', 'debit/credit']
  },
  
  // Chase format
  chase: {
    date: ['transaction date', 'post date'],
    description: ['description'],
    amount: ['amount'],
    balance: ['balance'],
    type: ['type']
  },
  
  // Bank of America format
  boa: {
    date: ['posted date', 'date'],
    description: ['payee'],
    amount: ['amount'],
    balance: ['running bal.', 'balance']
  }
};

function normalizeHeaders(headers: string[]): string[] {
  return headers.map(header => 
    header.toLowerCase().trim().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ')
  );
}

function findColumnIndex(normalizedHeaders: string[], possibleNames: string[]): number {
  for (const name of possibleNames) {
    const index = normalizedHeaders.findIndex(header => 
      header.includes(name.toLowerCase()) || name.toLowerCase().includes(header)
    );
    if (index !== -1) return index;
  }
  return -1;
}

function parseAmount(value: string): { amount: number; type: 'income' | 'expense'; isValid: boolean } {
  if (!value || value.trim() === '') return { amount: 0, type: 'expense', isValid: false };
  
  // Clean the value
  const cleanValue = value.replace(/[$,\s]/g, '').replace(/[()]/g, '');
  const numericValue = parseFloat(cleanValue);
  
  if (isNaN(numericValue)) return { amount: 0, type: 'expense', isValid: false };
  
  // Determine if it's income or expense
  // Negative values or values in parentheses are typically expenses
  const isNegative = value.includes('(') || value.includes('-') || numericValue < 0;
  
  return {
    amount: Math.abs(numericValue),
    type: isNegative ? 'expense' : 'income',
    isValid: true
  };
}

function parseDate(dateString: string): Date | null {
  if (!dateString) return null;
  
  // Try different date formats
  const formats = [
    /^\d{1,2}\/\d{1,2}\/\d{4}$/, // MM/DD/YYYY
    /^\d{4}-\d{1,2}-\d{1,2}$/, // YYYY-MM-DD
    /^\d{1,2}-\d{1,2}-\d{4}$/, // MM-DD-YYYY
    /^\d{1,2}\/\d{1,2}\/\d{2}$/, // MM/DD/YY
  ];
  
  const date = new Date(dateString);
  if (!isNaN(date.getTime())) {
    return date;
  }
  
  return null;
}

function categorizeTransaction(description: string): string {
  const desc = description.toLowerCase();
  
  // Define category keywords
  const categories = {
    'Food & Dining': ['restaurant', 'cafe', 'starbucks', 'mcdonalds', 'food', 'dining', 'pizza', 'grocery', 'market'],
    'Transportation': ['gas', 'fuel', 'uber', 'lyft', 'taxi', 'parking', 'metro', 'bus', 'train'],
    'Shopping': ['amazon', 'target', 'walmart', 'store', 'purchase', 'retail'],
    'Entertainment': ['movie', 'netflix', 'spotify', 'game', 'entertainment', 'cinema'],
    'Utilities': ['electric', 'gas', 'water', 'internet', 'phone', 'utility', 'bill'],
    'Healthcare': ['pharmacy', 'doctor', 'medical', 'health', 'hospital'],
    'Banking': ['fee', 'interest', 'transfer', 'deposit', 'withdrawal', 'atm'],
    'Housing': ['rent', 'mortgage', 'apartment', 'home', 'property']
  };
  
  for (const [category, keywords] of Object.entries(categories)) {
    if (keywords.some(keyword => desc.includes(keyword))) {
      return category;
    }
  }
  
  return 'Other';
}

export function processCSV(csvContent: string, userId: string): ProcessCSVResult {
  const result: ProcessCSVResult = {
    transactions: [],
    errors: [],
    summary: {
      totalRows: 0,
      validTransactions: 0,
      errorCount: 0
    }
  };
  
  try {
    const parsed = Papa.parse(csvContent, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header: string) => header.trim()
    });
    
    if (parsed.errors.length > 0) {
      result.errors.push(`CSV parsing errors: ${parsed.errors.map((e: any) => e.message).join(', ')}`);
    }
    
    const data = parsed.data as CSVRow[];
    result.summary.totalRows = data.length;
    
    if (data.length === 0) {
      result.errors.push('No data found in CSV file');
      return result;
    }
    
    // Normalize headers for column detection
    const headers = Object.keys(data[0]);
    const normalizedHeaders = normalizeHeaders(headers);
    
    // Find column indices for different formats
    const dateIndex = findColumnIndex(normalizedHeaders, BANK_FORMATS.generic.date);
    const descriptionIndex = findColumnIndex(normalizedHeaders, BANK_FORMATS.generic.description);
    const amountIndex = findColumnIndex(normalizedHeaders, BANK_FORMATS.generic.amount);
    const balanceIndex = findColumnIndex(normalizedHeaders, BANK_FORMATS.generic.balance);
    
    if (dateIndex === -1 || descriptionIndex === -1 || amountIndex === -1) {
      result.errors.push('Required columns not found. Please ensure your CSV has Date, Description, and Amount columns.');
      return result;
    }
    
    // Process each row
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const rowValues = Object.values(row);
      
      try {
        // Extract data using found indices
        const dateStr = rowValues[dateIndex];
        const description = rowValues[descriptionIndex];
        const amountStr = rowValues[amountIndex];
        const balanceStr = balanceIndex !== -1 ? rowValues[balanceIndex] : null;
        
        // Validate required fields
        if (!dateStr || !description || !amountStr) {
          result.errors.push(`Row ${i + 1}: Missing required fields`);
          result.summary.errorCount++;
          continue;
        }
        
        // Parse date
        const date = parseDate(dateStr);
        if (!date) {
          result.errors.push(`Row ${i + 1}: Invalid date format: ${dateStr}`);
          result.summary.errorCount++;
          continue;
        }
        
        // Parse amount and determine type
        const { amount, type, isValid } = parseAmount(amountStr);
        if (!isValid) {
          result.errors.push(`Row ${i + 1}: Invalid amount: ${amountStr}`);
          result.summary.errorCount++;
          continue;
        }
        
        // Parse balance if available
        let balance = null;
        if (balanceStr) {
          const balanceResult = parseAmount(balanceStr);
          balance = balanceResult.isValid ? balanceResult.amount : null;
        }
        
        // Categorize transaction
        const category = categorizeTransaction(description);
        
        // Create transaction
        const transaction: InsertTransaction = {
          userId,
          date,
          description: description.trim(),
          amount: amount.toString(),
          category,
          type,
          balance: balance ? balance.toString() : null
        };
        
        result.transactions.push(transaction);
        result.summary.validTransactions++;
        
      } catch (error) {
        result.errors.push(`Row ${i + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        result.summary.errorCount++;
      }
    }
    
  } catch (error) {
    result.errors.push(`Failed to process CSV: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
  
  return result;
}