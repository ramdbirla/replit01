# AI Financial Advisor - Low Level Design Document

## Document Information
- **Version**: 1.0
- **Date**: September 18, 2025
- **Author**: Development Team
- **Purpose**: Detailed technical specifications for AI Financial Advisor implementation

---

## 1. Introduction

### 1.1 Document Scope
This Low Level Design (LLD) document provides detailed technical specifications for implementing the AI Financial Advisor application. It covers component interfaces, data structures, algorithms, and implementation details.

### 1.2 System Context
The AI Financial Advisor processes bank statements, provides financial analysis, and offers personalized recommendations through an AI-powered chat interface with a professional sky blue theme.

---

## 2. Technology Stack Details

### 2.1 Frontend Technology Stack
```typescript
// Core Dependencies
React: "^18.2.0"
TypeScript: "^5.0.0"
Vite: "^4.4.0"

// UI and Styling
@radix-ui/react-*: "^1.0.0"  // UI primitives
tailwindcss: "^3.3.0"        // Utility-first CSS
shadcn/ui: "latest"          // Component library
lucide-react: "^0.263.1"     // Icon library

// State Management and Data Fetching
@tanstack/react-query: "^4.32.0"  // Server state management
wouter: "^2.11.0"                 // Lightweight router

// Form Handling
react-hook-form: "^7.45.0"
@hookform/resolvers: "^3.1.0"
zod: "^3.21.0"

// Data Visualization
recharts: "^2.7.0"
```

### 2.2 Backend Technology Stack
```typescript
// Runtime and Framework
Node.js: "20.x"
Express.js: "^4.18.0"
TypeScript: "^5.0.0"

// Database and ORM
PostgreSQL: "15.x"
Drizzle ORM: "^0.28.0"
@neondatabase/serverless: "^0.4.0"

// AI Integration
OpenAI SDK: "^4.0.0"  // For Azure OpenAI compatibility

// File Processing
multer: "^1.4.5"      // File upload handling  
papaparse: "^5.4.0"   // CSV parsing

// Authentication and Security
express-session: "^1.17.0"
bcrypt: "^5.1.0"
helmet: "^7.0.0"

// Validation and Utilities
zod: "^3.21.0"
date-fns: "^2.30.0"
```

---

## 3. Database Design

### 3.1 Schema Definitions

#### 3.1.1 Drizzle Schema Implementation
```typescript
// shared/schema.ts
import { pgTable, serial, varchar, text, decimal, date, timestamp, integer, jsonb } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

// Users table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  firstName: varchar('first_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Transactions table
export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  date: date('date').notNull(),
  description: text('description').notNull(),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  category: varchar('category', { length: 100 }),
  type: varchar('type', { length: 20 }).notNull(), // 'income' | 'expense'
  account: varchar('account', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow(),
});

// Financial analysis cache
export const financialAnalysis = pgTable('financial_analysis', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  analysisType: varchar('analysis_type', { length: 50 }).notNull(),
  analysisData: jsonb('analysis_data').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  expiresAt: timestamp('expires_at'),
});

// Chat conversations
export const conversations = pgTable('conversations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  sessionId: varchar('session_id', { length: 255 }).notNull(),
  messages: jsonb('messages').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
});

export type User = typeof users.$inferSelect;
export type NewUser = z.infer<typeof insertUserSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = z.infer<typeof insertTransactionSchema>;
```

### 3.2 Database Indexes and Constraints
```sql
-- Performance indexes
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_date ON transactions(date);
CREATE INDEX idx_transactions_category ON transactions(category);
CREATE INDEX idx_transactions_type ON transactions(type);

-- Composite indexes for common queries
CREATE INDEX idx_transactions_user_date ON transactions(user_id, date);
CREATE INDEX idx_transactions_user_category ON transactions(user_id, category);

-- Analysis cache optimization
CREATE INDEX idx_financial_analysis_user_type ON financial_analysis(user_id, analysis_type);
CREATE INDEX idx_financial_analysis_expires ON financial_analysis(expires_at);
```

---

## 4. API Design and Implementation

### 4.1 REST API Endpoints

#### 4.1.1 Authentication Endpoints
```typescript
// server/routes/auth.ts
interface AuthRoutes {
  'POST /api/auth/login': {
    body: { email: string; password: string };
    response: { user: User; sessionId: string } | { error: string };
  };
  
  'POST /api/auth/register': {
    body: NewUser & { password: string };
    response: { user: User } | { error: string };
  };
  
  'POST /api/auth/logout': {
    response: { success: boolean };
  };
  
  'GET /api/auth/me': {
    response: { user: User } | { error: string };
  };
}
```

#### 4.1.2 Transaction Management Endpoints
```typescript
// server/routes/transactions.ts
interface TransactionRoutes {
  'POST /api/transactions/upload': {
    body: FormData; // CSV file
    response: { 
      transactions: Transaction[];
      summary: {
        totalProcessed: number;
        totalIncome: number;
        totalExpenses: number;
      };
    };
  };
  
  'GET /api/transactions': {
    query: {
      startDate?: string;
      endDate?: string;
      category?: string;
      type?: 'income' | 'expense';
    };
    response: Transaction[];
  };
  
  'PUT /api/transactions/:id': {
    params: { id: string };
    body: Partial<Transaction>;
    response: Transaction | { error: string };
  };
  
  'DELETE /api/transactions/:id': {
    params: { id: string };
    response: { success: boolean } | { error: string };
  };
}
```

#### 4.1.3 Financial Analysis Endpoints
```typescript
// server/routes/analysis.ts
interface AnalysisRoutes {
  'GET /api/analysis/spending': {
    query: {
      startDate?: string;
      endDate?: string;
    };
    response: SpendingAnalysis;
  };
  
  'GET /api/analysis/budget': {
    response: BudgetRecommendation;
  };
  
  'POST /api/analysis/refresh': {
    response: { success: boolean; timestamp: string };
  };
}

interface SpendingAnalysis {
  totalIncome: number;
  totalExpenses: number;
  netIncome: number;
  categories: Record<string, {
    amount: number;
    percentage: number;
    transactions: number;
  }>;
  insights: string[];
  recommendations: string[];
  monthlyTrends?: Array<{
    month: string;
    income: number;
    expenses: number;
    net: number;
  }>;
}
```

#### 4.1.4 AI Chat Endpoints
```typescript
// server/routes/chat.ts
interface ChatRoutes {
  'POST /api/chat/message': {
    body: {
      message: string;
      sessionId?: string;
    };
    response: {
      response: string;
      sessionId: string;
      timestamp: string;
    };
  };
  
  'GET /api/chat/history': {
    query: { sessionId: string };
    response: {
      messages: Array<{
        role: 'user' | 'assistant';
        content: string;
        timestamp: string;
      }>;
    };
  };
}
```

### 4.2 Request/Response Middleware Implementation

#### 4.2.1 Authentication Middleware
```typescript
// server/middleware/auth.ts
import { Request, Response, NextFunction } from 'express';

interface AuthenticatedRequest extends Request {
  user?: User;
}

export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const sessionId = req.session?.userId;
    if (!sessionId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const user = await getUserById(sessionId);
    if (!user) {
      return res.status(401).json({ error: 'Invalid session' });
    }
    
    req.user = user;
    next();
  } catch (error) {
    res.status(500).json({ error: 'Authentication error' });
  }
};
```

#### 4.2.2 Validation Middleware
```typescript
// server/middleware/validation.ts
import { z } from 'zod';

export const validateBody = (schema: z.ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          error: 'Validation failed',
          details: error.errors,
        });
      }
      next(error);
    }
  };
};
```

---

## 5. File Processing Implementation

### 5.1 CSV Upload and Processing
```typescript
// server/lib/csvProcessor.ts
import Papa from 'papaparse';
import { Transaction } from '@shared/schema';

interface CSVRow {
  [key: string]: string;
}

export class CSVProcessor {
  private static BANK_FORMATS = {
    CHASE: {
      dateColumn: 'Transaction Date',
      descriptionColumn: 'Description',
      amountColumn: 'Amount',
    },
    BANK_OF_AMERICA: {
      dateColumn: 'Date',
      descriptionColumn: 'Description',
      amountColumn: 'Amount',
    },
    GENERIC: {
      dateColumn: 'date',
      descriptionColumn: 'description',
      amountColumn: 'amount',
    },
  };

  static async processCSV(
    fileBuffer: Buffer,
    userId: number
  ): Promise<Transaction[]> {
    const csvText = fileBuffer.toString('utf-8');
    
    const parseResult = Papa.parse<CSVRow>(csvText, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim(),
    });

    if (parseResult.errors.length > 0) {
      throw new Error(`CSV parsing error: ${parseResult.errors[0].message}`);
    }

    const format = this.detectBankFormat(parseResult.data);
    const transactions = parseResult.data
      .map((row) => this.transformRow(row, format, userId))
      .filter((transaction) => transaction !== null);

    return this.categorizeBankTransactions(transactions);
  }

  private static detectBankFormat(data: CSVRow[]): keyof typeof CSVProcessor.BANK_FORMATS {
    if (data.length === 0) return 'GENERIC';
    
    const headers = Object.keys(data[0]).map(h => h.toLowerCase());
    
    if (headers.includes('transaction date')) return 'CHASE';
    if (headers.includes('date') && headers.includes('amount')) return 'BANK_OF_AMERICA';
    return 'GENERIC';
  }

  private static transformRow(
    row: CSVRow,
    format: keyof typeof CSVProcessor.BANK_FORMATS,
    userId: number
  ): Transaction | null {
    const config = this.BANK_FORMATS[format];
    
    const date = this.parseDate(row[config.dateColumn]);
    const description = row[config.descriptionColumn]?.trim();
    const amount = this.parseAmount(row[config.amountColumn]);
    
    if (!date || !description || amount === null) {
      return null;
    }

    return {
      userId,
      date: date.toISOString().split('T')[0],
      description,
      amount: amount.toString(),
      type: amount >= 0 ? 'income' : 'expense',
      category: this.categorizeTransaction(description),
      account: 'imported',
      createdAt: new Date(),
    } as Transaction;
  }

  private static parseDate(dateStr: string): Date | null {
    if (!dateStr) return null;
    
    const formats = [
      /(\d{1,2})\/(\d{1,2})\/(\d{4})/,  // MM/DD/YYYY
      /(\d{4})-(\d{1,2})-(\d{1,2})/,   // YYYY-MM-DD
    ];
    
    for (const format of formats) {
      const match = dateStr.match(format);
      if (match) {
        const [, p1, p2, p3] = match;
        // Assume first format is MM/DD/YYYY, second is YYYY-MM-DD
        const date = format === formats[0] 
          ? new Date(parseInt(p3), parseInt(p1) - 1, parseInt(p2))
          : new Date(parseInt(p1), parseInt(p2) - 1, parseInt(p3));
        
        if (!isNaN(date.getTime())) return date;
      }
    }
    
    return null;
  }

  private static parseAmount(amountStr: string): number | null {
    if (!amountStr) return null;
    
    const cleanAmount = amountStr.replace(/[$,\s]/g, '');
    const amount = parseFloat(cleanAmount);
    
    return isNaN(amount) ? null : amount;
  }

  private static categorizeTransaction(description: string): string {
    const categories = {
      'Food & Dining': ['restaurant', 'cafe', 'food', 'dining', 'starbucks', 'mcdonald'],
      'Shopping': ['amazon', 'walmart', 'target', 'store', 'shop', 'retail'],
      'Transportation': ['gas', 'fuel', 'uber', 'lyft', 'parking', 'metro'],
      'Utilities': ['electric', 'water', 'gas', 'internet', 'phone', 'cable'],
      'Entertainment': ['netflix', 'spotify', 'movie', 'cinema', 'game'],
      'Healthcare': ['hospital', 'doctor', 'pharmacy', 'medical', 'health'],
      'Education': ['school', 'university', 'tuition', 'books', 'education'],
      'Income': ['payroll', 'salary', 'deposit', 'payment received'],
    };

    const lowerDesc = description.toLowerCase();
    
    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(keyword => lowerDesc.includes(keyword))) {
        return category;
      }
    }

    return 'Other';
  }

  private static async categorizeBankTransactions(
    transactions: Transaction[]
  ): Promise<Transaction[]> {
    // Enhanced categorization using AI could be implemented here
    return transactions;
  }
}
```

---

## 6. AI Integration Implementation

### 6.1 Azure OpenAI Integration
```typescript
// server/lib/openai.ts
import OpenAI from 'openai';

class AzureOpenAIService {
  private client: OpenAI;
  
  constructor() {
    const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
    const apiKey = process.env.AZURE_OPENAI_API_KEY;
    
    if (!endpoint || !apiKey) {
      throw new Error('Azure OpenAI credentials not configured');
    }

    this.client = new OpenAI({
      apiKey,
      baseURL: `${endpoint}/openai/deployments/gpt-5-mini/`,
      defaultQuery: { 'api-version': '2024-12-01-preview' },
      defaultHeaders: { 'api-key': apiKey },
    });
  }

  async generateChatResponse(
    userMessage: string,
    context: FinancialContext
  ): Promise<string> {
    const systemPrompt = this.buildSystemPrompt(context);
    
    try {
      const response = await this.client.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        max_tokens: 2000,
        // Note: temperature removed for gpt-5-mini compatibility
      });

      return response.choices[0].message.content || 
        "I apologize, but I couldn't generate a response. Please try again.";
    } catch (error) {
      console.error('Azure OpenAI error:', error);
      throw new Error('Failed to generate AI response');
    }
  }

  private buildSystemPrompt(context: FinancialContext): string {
    return `You are a knowledgeable financial advisor. Provide personalized advice based on the user's financial data.

FINANCIAL OVERVIEW:
- Monthly Income: $${context.totalIncome.toFixed(2)}
- Monthly Expenses: $${context.totalExpenses.toFixed(2)}
- Net Cash Flow: $${context.netIncome.toFixed(2)}
- Savings Rate: ${context.savingsRate.toFixed(1)}%

SPENDING BREAKDOWN:
${Object.entries(context.categories)
  .map(([cat, data]) => `• ${cat}: $${data.amount.toFixed(2)} (${data.percentage.toFixed(1)}%)`)
  .join('\\n')}

Provide practical, actionable advice. Be conversational and reference specific numbers from their financial data.`;
  }
}

interface FinancialContext {
  totalIncome: number;
  totalExpenses: number;
  netIncome: number;
  savingsRate: number;
  categories: Record<string, {
    amount: number;
    percentage: number;
  }>;
}
```

---

## 7. Frontend Component Implementation

### 7.1 Core React Components

#### 7.1.1 Dashboard Component
```typescript
// client/src/pages/Dashboard.tsx
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FinancialChart } from '@/components/charts/FinancialChart';
import { SpendingAnalysis } from '@shared/types';

export default function Dashboard() {
  const { data: analysis, isLoading } = useQuery({
    queryKey: ['/api/analysis/spending'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="p-6 space-y-6" data-testid="page-dashboard">
      <header>
        <h1 className="text-3xl font-bold text-foreground">Financial Overview</h1>
        <p className="text-muted-foreground">Your personal financial dashboard</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard
          title="Total Income"
          value={analysis?.totalIncome || 0}
          type="income"
          data-testid="card-total-income"
        />
        <MetricCard
          title="Total Expenses"
          value={analysis?.totalExpenses || 0}
          type="expense"
          data-testid="card-total-expenses"
        />
        <MetricCard
          title="Net Income"
          value={analysis?.netIncome || 0}
          type="net"
          data-testid="card-net-income"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card data-testid="chart-spending-category">
          <CardHeader>
            <CardTitle>Spending by Category</CardTitle>
            <CardDescription>Breakdown of your expenses by category</CardDescription>
          </CardHeader>
          <CardContent>
            <FinancialChart 
              type="pie" 
              data={analysis?.categories}
            />
          </CardContent>
        </Card>

        <Card data-testid="chart-monthly-trend">
          <CardHeader>
            <CardTitle>Monthly Trend</CardTitle>
            <CardDescription>Income vs expenses over time</CardDescription>
          </CardHeader>
          <CardContent>
            <FinancialChart 
              type="line" 
              data={analysis?.monthlyTrends}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

interface MetricCardProps {
  title: string;
  value: number;
  type: 'income' | 'expense' | 'net';
  'data-testid'?: string;
}

function MetricCard({ title, value, type, 'data-testid': testId }: MetricCardProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getValueColor = () => {
    switch (type) {
      case 'income': return 'text-success';
      case 'expense': return 'text-destructive';
      case 'net': return value >= 0 ? 'text-success' : 'text-destructive';
      default: return 'text-foreground';
    }
  };

  return (
    <Card data-testid={testId}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${getValueColor()}`}>
          {formatCurrency(value)}
        </div>
      </CardContent>
    </Card>
  );
}
```

#### 7.1.2 Chat Interface Component
```typescript
// client/src/components/ChatInterface.tsx
import { useState, useRef, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Send } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const sendMessage = useMutation({
    mutationFn: async (message: string) => {
      const response = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to send message');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: data.response,
        timestamp: data.timestamp,
      };
      setMessages(prev => [...prev, assistantMessage]);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sendMessage.isPending) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: input,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    sendMessage.mutate(input);
    setInput('');
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  return (
    <div className="flex flex-col h-full" data-testid="chat-interface">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => (
          <ChatMessage 
            key={index} 
            message={message} 
            data-testid={`chat-message-${index}`}
          />
        ))}
        {sendMessage.isPending && (
          <div className="flex justify-start">
            <Card className="p-3 bg-muted">
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-sm text-muted-foreground">AI is thinking...</span>
              </div>
            </Card>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t">
        <div className="flex space-x-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about budgeting, investments, or debt management..."
            className="flex-1 min-h-[44px] max-h-32 resize-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            data-testid="input-chat-message"
          />
          <Button 
            type="submit" 
            size="icon"
            disabled={!input.trim() || sendMessage.isPending}
            data-testid="button-send-message"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}

interface ChatMessageProps {
  message: ChatMessage;
  'data-testid'?: string;
}

function ChatMessage({ message, 'data-testid': testId }: ChatMessageProps) {
  const isUser = message.role === 'user';
  
  return (
    <div 
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
      data-testid={testId}
    >
      <Card className={`max-w-[80%] p-3 ${
        isUser 
          ? 'bg-primary text-primary-foreground' 
          : 'bg-muted'
      }`}>
        <p className="text-sm whitespace-pre-wrap">
          {message.content}
        </p>
        <p className="text-xs opacity-70 mt-1">
          {new Date(message.timestamp).toLocaleTimeString()}
        </p>
      </Card>
    </div>
  );
}
```

---

## 8. Error Handling and Logging

### 8.1 Backend Error Handling
```typescript
// server/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = 500;
  let message = 'Internal server error';

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
  } else if (error.name === 'UnauthorizedError') {
    statusCode = 401;
    message = 'Unauthorized access';
  }

  console.error(`[ERROR] ${req.method} ${req.path}:`, {
    error: error.message,
    stack: error.stack,
    statusCode,
    timestamp: new Date().toISOString(),
  });

  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && {
      stack: error.stack,
    }),
  });
};
```

### 8.2 Frontend Error Boundaries
```typescript
// client/src/components/ErrorBoundary.tsx
import { Component, ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error boundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <Card className="max-w-md w-full">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 p-3 rounded-full bg-destructive/10">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <CardTitle>Something went wrong</CardTitle>
              <CardDescription>
                An unexpected error occurred. Please try refreshing the page.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button onClick={this.handleReset} className="mr-2">
                Try Again
              </Button>
              <Button 
                variant="outline" 
                onClick={() => window.location.reload()}
              >
                Refresh Page
              </Button>
              {process.env.NODE_ENV === 'development' && (
                <details className="mt-4 text-left">
                  <summary className="cursor-pointer text-sm text-muted-foreground">
                    Error Details
                  </summary>
                  <pre className="mt-2 text-xs bg-muted p-2 rounded overflow-auto">
                    {this.state.error?.stack}
                  </pre>
                </details>
              )}
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
```

---

## 9. Performance Optimization

### 9.1 Database Query Optimization
```typescript
// server/lib/queries.ts
export class OptimizedQueries {
  static async getUserTransactionsWithAnalysis(userId: number) {
    // Single query to fetch transactions with aggregated data
    return await db
      .select({
        transaction: transactions,
        categoryTotal: sum(transactions.amount).as('category_total'),
        categoryCount: count(transactions.id).as('category_count'),
      })
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .groupBy(transactions.category)
      .orderBy(desc(transactions.date));
  }

  static async getCachedAnalysis(userId: number, analysisType: string) {
    return await db
      .select()
      .from(financialAnalysis)
      .where(
        and(
          eq(financialAnalysis.userId, userId),
          eq(financialAnalysis.analysisType, analysisType),
          gt(financialAnalysis.expiresAt, new Date())
        )
      )
      .limit(1);
  }
}
```

### 9.2 Frontend Performance Optimizations
```typescript
// client/src/hooks/useOptimizedQuery.ts
import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { useMemo } from 'react';

export function useOptimizedFinancialData<T>(
  queryKey: string[],
  options?: UseQueryOptions<T>
) {
  return useQuery({
    queryKey,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 30 * 60 * 1000, // 30 minutes
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    ...options,
  });
}

// Memoized expensive calculations
export function useMemoizedCategories(transactions: Transaction[]) {
  return useMemo(() => {
    return transactions.reduce((acc, transaction) => {
      const category = transaction.category || 'Other';
      if (!acc[category]) {
        acc[category] = { total: 0, count: 0 };
      }
      acc[category].total += parseFloat(transaction.amount);
      acc[category].count += 1;
      return acc;
    }, {} as Record<string, { total: number; count: number }>);
  }, [transactions]);
}
```

---

## 10. Testing Implementation

### 10.1 Unit Test Examples
```typescript
// server/tests/csvProcessor.test.ts
import { CSVProcessor } from '../lib/csvProcessor';

describe('CSVProcessor', () => {
  describe('processCSV', () => {
    it('should process valid Chase bank CSV format', async () => {
      const csvContent = `Transaction Date,Description,Amount
01/15/2024,STARBUCKS COFFEE,4.85
01/16/2024,DIRECT DEPOSIT PAYROLL,2500.00`;
      
      const buffer = Buffer.from(csvContent);
      const transactions = await CSVProcessor.processCSV(buffer, 1);
      
      expect(transactions).toHaveLength(2);
      expect(transactions[0]).toMatchObject({
        description: 'STARBUCKS COFFEE',
        amount: '4.85',
        type: 'expense',
        category: 'Food & Dining',
      });
    });

    it('should handle invalid CSV format gracefully', async () => {
      const invalidCSV = 'invalid,csv,content\nno,proper,headers';
      const buffer = Buffer.from(invalidCSV);
      
      await expect(
        CSVProcessor.processCSV(buffer, 1)
      ).rejects.toThrow('CSV parsing error');
    });
  });
});
```

### 10.2 Integration Test Examples
```typescript
// server/tests/api.test.ts
import request from 'supertest';
import { app } from '../index';

describe('API Integration Tests', () => {
  describe('POST /api/transactions/upload', () => {
    it('should upload and process CSV file', async () => {
      const response = await request(app)
        .post('/api/transactions/upload')
        .attach('file', Buffer.from('date,description,amount\n2024-01-01,Test,100'), 'test.csv')
        .expect(200);

      expect(response.body).toHaveProperty('transactions');
      expect(response.body).toHaveProperty('summary');
      expect(response.body.summary.totalProcessed).toBeGreaterThan(0);
    });
  });

  describe('GET /api/analysis/spending', () => {
    it('should return spending analysis', async () => {
      const response = await request(app)
        .get('/api/analysis/spending')
        .expect(200);

      expect(response.body).toHaveProperty('totalIncome');
      expect(response.body).toHaveProperty('totalExpenses');
      expect(response.body).toHaveProperty('categories');
    });
  });
});
```

---

## 11. Security Implementation Details

### 11.1 Input Validation and Sanitization
```typescript
// server/lib/validation.ts
import { z } from 'zod';
import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

const window = new JSDOM('').window;
const purify = DOMPurify(window);

export const sanitizeInput = (input: string): string => {
  return purify.sanitize(input, { ALLOWED_TAGS: [] });
};

export const transactionSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  description: z.string().min(1).max(500).transform(sanitizeInput),
  amount: z.string().regex(/^-?\d+\.?\d*$/),
  category: z.string().max(100).optional().transform(val => val ? sanitizeInput(val) : val),
  type: z.enum(['income', 'expense']),
});

export const chatMessageSchema = z.object({
  message: z.string()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message too long')
    .transform(sanitizeInput),
  sessionId: z.string().uuid().optional(),
});
```

This Low Level Design document provides comprehensive implementation details for the AI Financial Advisor application. It covers all major components, APIs, database design, and security considerations necessary for development and maintenance.