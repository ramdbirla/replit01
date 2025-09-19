import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { db } from "./db";
import { processCSV } from "./lib/csvProcessor";
import { analyzeSpendingPatterns, generateBudgetRecommendations, generateChatResponse } from "./lib/openai";
import { insertTransactionSchema, insertConversationSchema, insertConsentAuditSchema, type Message, CURRENT_CONSENT_VERSION, transactions as transactionsTable } from "@shared/schema";
import { eq } from "drizzle-orm";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { z } from "zod";
import { URL } from "url";
import isPrivateIp from "private-ip";

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Replit Authentication
  await setupAuth(app);

  // Health check (public route)
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // SIMPLIFIED TEST ROUTE: CSV processing only (no user/consent validation)
  app.post('/api/test-upload-csv', upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const testUserId = 'test-user-demo';
      const csvContent = req.file.buffer.toString('utf8');
      
      console.log('=== CSV UPLOAD TEST ===');
      console.log('Processing CSV for test user:', testUserId);
      console.log('CSV content preview:', csvContent.substring(0, 200));
      
      // Process CSV
      const result = processCSV(csvContent, testUserId);
      console.log('CSV processing result:', result.summary);

      if (result.transactions.length === 0) {
        return res.status(400).json({ 
          error: 'No valid transactions found',
          details: result.errors,
          csvPreview: csvContent.substring(0, 500)
        });
      }

      // Try to save transactions to database, fallback to mock success if unavailable
      console.log('Saving transactions to database...');
      const savedTransactions = [];
      let databaseAvailable = true;
      
      try {
        for (const transaction of result.transactions) {
          const [savedTransaction] = await db.insert(transactionsTable).values({
            userId: testUserId,
            date: transaction.date,
            description: transaction.description,
            amount: transaction.amount,
            category: transaction.category,
            type: transaction.type,
            balance: transaction.balance
          }).returning();
          savedTransactions.push(savedTransaction);
        }
        console.log('Saved transactions count:', savedTransactions.length);
      } catch (dbError: any) {
        console.log('Database unavailable for upload, using fallback mode:', dbError?.message || 'Unknown error');
        databaseAvailable = false;
        // In fallback mode, simulate successful processing for demo purposes
        result.transactions.forEach((transaction, index) => {
          savedTransactions.push({
            id: `mock-${index}`,
            ...transaction,
            createdAt: new Date()
          });
        });
        console.log('Mock saved transactions count:', savedTransactions.length);
      }

      // Response with appropriate message based on database availability
      res.json({
        success: true,
        summary: result.summary,
        errors: result.errors,
        transactionCount: savedTransactions.length,
        transactions: savedTransactions.slice(0, 5), // First 5 for verification
        message: databaseAvailable 
          ? 'CSV processing completed successfully!' 
          : 'CSV processing completed (demo mode - database unavailable)',
        fallbackMode: !databaseAvailable
      });
    } catch (error) {
      console.error('CSV test error:', error);
      res.status(500).json({ 
        error: 'Failed to process CSV file',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // SIMPLIFIED TEST ROUTE: Chat with AI financial analysis (no authentication)
  app.post('/api/test-chat', async (req: any, res) => {
    try {
      const { message } = req.body;
      
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }

      const testUserId = 'test-user-demo';
      console.log('=== TEST CHAT ===');
      console.log('User message:', message);
      console.log('Getting transactions for test user:', testUserId);
      
      let userTransactions: any[] = [];
      let analysisContext: any = undefined;
      
      // Try to get user's financial transactions from database with fallback
      try {
        userTransactions = await db.select().from(transactionsTable).where(eq(transactionsTable.userId, testUserId));
        console.log('Found transactions:', userTransactions.length);
        
        if (userTransactions.length > 0) {
          console.log('Analyzing spending patterns...');
          analysisContext = await analyzeSpendingPatterns(userTransactions);
          console.log('Analysis completed:', {
            totalIncome: analysisContext.totalIncome,
            totalExpenses: analysisContext.totalExpenses,
            netIncome: analysisContext.netIncome,
            categoryCount: Object.keys(analysisContext.categories).length
          });
        }
      } catch (dbError: any) {
        console.log('Database unavailable for test chat, using fallback mode:', dbError?.message || 'Unknown error');
        userTransactions = [];
        analysisContext = undefined;
      }

      // Generate monthly trends for complete chart data
      let enhancedAnalysis = analysisContext;
      if (analysisContext && userTransactions.length > 0) {
        try {
          const monthlyTrends = generateMonthlyTrends(userTransactions);
          enhancedAnalysis = {
            ...analysisContext,
            monthlyTrends,
            transactionCount: userTransactions.length
          };
        } catch (trendError: any) {
          console.log('Error generating trends, using basic analysis:', trendError?.message || 'Unknown error');
          enhancedAnalysis = analysisContext;
        }
      }

      // Generate AI response with financial context (this should work even without DB)
      console.log('Generating AI response...');
      const aiResponse = await generateChatResponse(message, userTransactions, analysisContext);
      console.log('AI response length:', aiResponse.length);

      res.json({
        response: aiResponse,
        hasTransactionData: userTransactions.length > 0,
        transactionCount: userTransactions.length,
        analysis: enhancedAnalysis || null,
        testMode: true,
        fallbackMode: userTransactions.length === 0
      });
    } catch (error) {
      console.error('Test chat error:', error);
      res.status(500).json({ 
        error: 'Failed to generate response',
        response: "I'm experiencing technical difficulties. Please try again.",
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // SIMPLIFIED TEST ROUTE: Financial analysis (no authentication)
  app.get('/api/test-analysis', async (req: any, res) => {
    try {
      const testUserId = 'test-user-demo';
      console.log('=== TEST ANALYSIS ===');
      console.log('Getting analysis for test user:', testUserId);
      
      let userTransactions: any[] = [];
      
      // Try to get user's financial transactions from database with fallback
      try {
        userTransactions = await db.select().from(transactionsTable).where(eq(transactionsTable.userId, testUserId));
        console.log('Found transactions:', userTransactions.length);
      } catch (dbError: any) {
        console.log('Database unavailable for analysis, using fallback mode:', dbError?.message || 'Unknown error');
        // Return mock data for demo purposes when database is unavailable
        return res.json({
          totalIncome: 8500,
          totalExpenses: 6200,
          netIncome: 2300,
          categories: {
            "Housing": { amount: 2200, percentage: 35.5, transactions: 12 },
            "Food & Dining": { amount: 850, percentage: 13.7, transactions: 28 },
            "Transportation": { amount: 420, percentage: 6.8, transactions: 15 },
            "Entertainment": { amount: 320, percentage: 5.2, transactions: 18 },
            "Utilities": { amount: 380, percentage: 6.1, transactions: 8 },
            "Shopping": { amount: 580, percentage: 9.4, transactions: 22 },
            "Healthcare": { amount: 290, percentage: 4.7, transactions: 6 },
            "Other": { amount: 1160, percentage: 18.7, transactions: 35 }
          },
          monthlyTrends: [
            { month: "Jan 2024", income: 8200, expenses: 6100, net: 2100 },
            { month: "Feb 2024", income: 8300, expenses: 5900, net: 2400 },
            { month: "Mar 2024", income: 8100, expenses: 6300, net: 1800 },
            { month: "Apr 2024", income: 8500, expenses: 6200, net: 2300 },
            { month: "May 2024", income: 8600, expenses: 6400, net: 2200 },
            { month: "Jun 2024", income: 8400, expenses: 6000, net: 2400 }
          ],
          insights: [
            'Your spending is well-distributed across categories',
            'You maintain a healthy 27% savings rate',
            'Housing costs are within the recommended 30% of income'
          ],
          recommendations: [
            'Consider increasing your emergency fund to 6 months of expenses',
            'Look into high-yield savings accounts for better returns',
            'Review subscription services in the "Other" category for potential savings'
          ],
          transactionCount: 142,
          fallbackMode: true
        });
      }
      
      if (userTransactions.length === 0) {
        return res.json({
          totalIncome: 0,
          totalExpenses: 0,
          netIncome: 0,
          categories: {},
          monthlyTrends: [],
          insights: ['Upload bank statements to get started with AI analysis'],
          recommendations: [],
          transactionCount: 0
        });
      }

      // Analyze spending patterns
      console.log('Analyzing spending patterns...');
      const analysis = await analyzeSpendingPatterns(userTransactions);
      
      // Generate monthly trends for complete chart data
      const monthlyTrends = generateMonthlyTrends(userTransactions);
      
      const enhancedAnalysis = {
        ...analysis,
        monthlyTrends,
        transactionCount: userTransactions.length
      };

      console.log('Analysis completed:', {
        totalIncome: analysis.totalIncome,
        totalExpenses: analysis.totalExpenses,
        netIncome: analysis.netIncome,
        categoryCount: Object.keys(analysis.categories).length,
        transactionCount: userTransactions.length
      });

      res.json(enhancedAnalysis);
    } catch (error) {
      console.error('Test analysis error:', error);
      res.status(500).json({ 
        error: 'Failed to generate analysis',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Get authenticated user info
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error('Error fetching user:', error);
      res.status(500).json({ message: 'Failed to fetch user' });
    }
  });

  // Upload and process CSV bank statements
  app.post('/api/upload-csv', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const userId = req.user.claims.sub;
      
      // Check if user has valid consent before allowing upload
      const hasValidConsent = await storage.hasValidConsent(userId);
      if (!hasValidConsent) {
        return res.status(403).json({ 
          error: 'Data consent required',
          code: 'CONSENT_REQUIRED',
          message: 'You must accept the data use policy before uploading financial statements.',
          requiredVersion: CURRENT_CONSENT_VERSION
        });
      }
      const csvContent = req.file.buffer.toString('utf8');
      const result = processCSV(csvContent, userId);

      if (result.transactions.length === 0) {
        return res.status(400).json({ 
          error: 'No valid transactions found',
          details: result.errors
        });
      }

      // Save transactions to storage
      const savedTransactions = await storage.createTransactions(result.transactions);

      // Generate AI analysis
      const analysis = await analyzeSpendingPatterns(savedTransactions);
      
      // Save analysis
      await storage.createFinancialAnalysis({
        userId,
        analysisType: 'spending_pattern',
        data: analysis
      });

      res.json({
        success: true,
        summary: result.summary,
        errors: result.errors,
        analysis,
        transactionCount: savedTransactions.length
      });
    } catch (error) {
      console.error('CSV upload error:', error);
      res.status(500).json({ 
        error: 'Failed to process CSV file',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Get financial analysis data for charts
  app.get('/api/analysis', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transactions = await storage.getTransactionsByUserId(userId);
      
      if (transactions.length === 0) {
        return res.json({
          totalIncome: 0,
          totalExpenses: 0,
          netIncome: 0,
          categories: {},
          monthlyTrends: [],
          insights: ['Upload bank statements to get started with AI analysis'],
          recommendations: []
        });
      }

      const analysis = await analyzeSpendingPatterns(transactions);
      
      // Generate monthly trends for charts
      const monthlyTrends = generateMonthlyTrends(transactions);
      
      res.json({
        ...analysis,
        monthlyTrends,
        transactionCount: transactions.length
      });
    } catch (error) {
      console.error('Analysis error:', error);
      res.status(500).json({ error: 'Failed to generate analysis' });
    }
  });

  // Get budget recommendations
  app.get('/api/budget-recommendations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transactions = await storage.getTransactionsByUserId(userId);
      
      if (transactions.length === 0) {
        return res.json({
          suggestedBudget: {},
          savingsTarget: 0,
          investmentSuggestions: ['Upload bank statements to get personalized recommendations']
        });
      }

      const analysis = await analyzeSpendingPatterns(transactions);
      const recommendations = await generateBudgetRecommendations(analysis);
      
      res.json(recommendations);
    } catch (error) {
      console.error('Budget recommendations error:', error);
      res.status(500).json({ error: 'Failed to generate budget recommendations' });
    }
  });

  // Chat endpoint
  app.post('/api/chat', isAuthenticated, async (req: any, res) => {
    try {
      const { message } = req.body;
      
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }

      const userId = req.user.claims.sub;
      let transactions: any[] = [];
      let analysisContext: any = undefined;
      
      // Try to get user's financial context, but don't fail if database is down
      try {
        transactions = await storage.getTransactionsByUserId(userId);
        if (transactions.length > 0) {
          analysisContext = await analyzeSpendingPatterns(transactions);
        }
      } catch (dbError: any) {
        console.log('Database unavailable for chat context, using fallback mode:', dbError?.message || 'Unknown error');
        transactions = [];
        analysisContext = undefined;
      }

      // Generate AI response
      const aiResponse = await generateChatResponse(message, transactions, analysisContext);
      
      // Try to save conversation, but don't fail if database is down
      let conversationId = null;
      try {
        const conversationMessages: Message[] = [
          { role: 'user', content: message, timestamp: new Date() },
          { role: 'assistant', content: aiResponse, timestamp: new Date() }
        ];

        // Get or create conversation
        let conversation = await storage.getLatestConversation(userId);
        
        if (conversation) {
          // Update existing conversation
          const existingMessages = conversation.messages as Message[];
          const updatedMessages = [...existingMessages, ...conversationMessages];
          conversation = await storage.updateConversation(conversation.id, updatedMessages);
        } else {
          // Create new conversation
          conversation = await storage.createConversation({
            userId,
            messages: conversationMessages
          });
        }
        
        conversationId = conversation?.id;
      } catch (dbError: any) {
        console.log('Database unavailable for conversation storage, continuing without saving:', dbError?.message || 'Unknown error');
      }

      res.json({
        response: aiResponse,
        conversationId
      });
    } catch (error) {
      console.error('Chat error:', error);
      res.status(500).json({ 
        error: 'Failed to generate response',
        response: "I'm experiencing technical difficulties. Please try again."
      });
    }
  });

  // Get conversation history
  app.get('/api/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversations = await storage.getConversationsByUserId(userId);
      res.json(conversations);
    } catch (error) {
      console.error('Get conversations error:', error);
      res.status(500).json({ error: 'Failed to fetch conversations' });
    }
  });

  // Get transactions
  app.get('/api/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { startDate, endDate, limit = '100' } = req.query;
      
      let transactions;
      if (startDate && endDate) {
        transactions = await storage.getTransactionsByUserIdAndDateRange(
          userId,
          new Date(startDate as string),
          new Date(endDate as string)
        );
      } else {
        transactions = await storage.getTransactionsByUserId(userId);
      }

      // Limit results
      const limitedTransactions = transactions.slice(0, parseInt(limit as string));
      
      res.json({
        transactions: limitedTransactions,
        total: transactions.length
      });
    } catch (error) {
      console.error('Get transactions error:', error);
      res.status(500).json({ error: 'Failed to fetch transactions' });
    }
  });

  // Consent management endpoints
  
  // Check user's consent status
  app.get('/api/consent/status', async (req: any, res) => {
    try {
      // Demo mode: always require consent for demo user
      const isDemoMode = !req.isAuthenticated();
      if (isDemoMode) {
        return res.json({
          hasValidConsent: false,
          currentVersion: CURRENT_CONSENT_VERSION,
          userConsentVersion: null,
          consentTimestamp: null
        });
      }
      
      const userId = req.user.claims.sub;
      const hasValidConsent = await storage.hasValidConsent(userId);
      const user = await storage.getUser(userId);
      
      res.json({
        hasValidConsent,
        currentVersion: CURRENT_CONSENT_VERSION,
        userConsentVersion: user?.consentVersion,
        consentTimestamp: user?.consentTimestamp
      });
    } catch (error) {
      console.error('Consent status error:', error);
      res.status(500).json({ error: 'Failed to check consent status' });
    }
  });
  
  // Accept consent
  app.post('/api/consent/accept', async (req: any, res) => {
    try {
      // Demo mode: simulate consent acceptance
      const isDemoMode = !req.isAuthenticated();
      if (isDemoMode) {
        return res.json({
          success: true,
          consentVersion: CURRENT_CONSENT_VERSION,
          timestamp: new Date().toISOString()
        });
      }
      
      const userId = req.user.claims.sub;
      const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
      const userAgent = req.get('User-Agent') || 'unknown';
      
      // Update user consent
      const updatedUser = await storage.updateUserConsent(userId, CURRENT_CONSENT_VERSION);
      
      // Create audit log entry
      await storage.createConsentAuditLog({
        userId,
        action: 'accepted',
        consentVersion: CURRENT_CONSENT_VERSION,
        ipAddress,
        userAgent
      });
      
      res.json({
        success: true,
        consentVersion: CURRENT_CONSENT_VERSION,
        timestamp: updatedUser?.consentTimestamp
      });
    } catch (error) {
      console.error('Accept consent error:', error);
      res.status(500).json({ error: 'Failed to save consent' });
    }
  });
  
  // Decline consent (for audit purposes)
  app.post('/api/consent/decline', async (req: any, res) => {
    try {
      // Demo mode: simulate consent decline
      const isDemoMode = !req.isAuthenticated();
      if (isDemoMode) {
        return res.json({
          success: true,
          message: 'Consent decline recorded'
        });
      }
      
      const userId = req.user.claims.sub;
      const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
      const userAgent = req.get('User-Agent') || 'unknown';
      
      // Create audit log entry for decline
      await storage.createConsentAuditLog({
        userId,
        action: 'declined',
        consentVersion: CURRENT_CONSENT_VERSION,
        ipAddress,
        userAgent
      });
      
      res.json({
        success: true,
        message: 'Consent decline recorded'
      });
    } catch (error) {
      console.error('Decline consent error:', error);
      res.status(500).json({ error: 'Failed to record consent decline' });
    }
  });

  // Input validation schema for admin API testing
  const adminApiTestSchema = z.object({
    method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']),
    url: z.string().url(),
    headers: z.record(z.string()).optional().default({}),
    body: z.string().optional()
  });

  // Allowed domains for admin API testing (security allowlist)
  const ALLOWED_API_DOMAINS = [
    'api.openai.com',
    'openai.azure.com',
    'azure.openai.com'
  ];

  // Security function to validate and sanitize URLs
  function validateAdminApiUrl(urlString: string): { isValid: boolean; error?: string; hostname?: string } {
    try {
      const url = new URL(urlString);
      
      // Only allow HTTPS
      if (url.protocol !== 'https:') {
        return { isValid: false, error: 'Only HTTPS URLs are allowed for security' };
      }
      
      // Check if domain is in allowlist
      const hostname = url.hostname.toLowerCase();
      const isAllowed = ALLOWED_API_DOMAINS.some(domain => 
        hostname === domain || hostname.endsWith('.' + domain)
      );
      
      if (!isAllowed) {
        return { isValid: false, error: `Domain ${hostname} is not in the allowed list for security reasons` };
      }
      
      // Additional check: prevent private/internal IPs
      if (isPrivateIp(hostname)) {
        return { isValid: false, error: 'Private/internal IP addresses are not allowed' };
      }
      
      return { isValid: true, hostname };
    } catch (error) {
      return { isValid: false, error: 'Invalid URL format' };
    }
  }

  // Admin API connectivity testing endpoint (secured with URL validation)
  // WARNING: This endpoint is available without authentication in development
  // In production, add proper authentication middleware
  app.post('/api/admin/test-api', async (req: any, res) => {
    try {
      // Validate request body structure
      const validationResult = adminApiTestSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({
          error: 'Invalid request format',
          status: 400,
          statusText: 'Bad Request',
          details: validationResult.error.issues
        });
      }
      
      const { method, url, headers, body } = validationResult.data;
      
      // Validate and sanitize URL
      const urlValidation = validateAdminApiUrl(url);
      if (!urlValidation.isValid) {
        return res.status(403).json({
          error: urlValidation.error,
          status: 403,
          statusText: 'Forbidden'
        });
      }

      const startTime = Date.now();
      let response: Response;
      let responseBody: string;
      let responseHeaders: Record<string, string> = {};

      try {
        // Prepare fetch options
        const fetchOptions: RequestInit = {
          method: method.toUpperCase(),
          headers,
          signal: AbortSignal.timeout(30000) // 30 second timeout
        };

        // Add body for non-GET requests
        if (method.toUpperCase() !== 'GET' && method.toUpperCase() !== 'HEAD' && body) {
          fetchOptions.body = body;
        }

        console.log(`=== ADMIN API TEST ===`);
        console.log(`Testing: ${method.toUpperCase()} ${urlValidation.hostname}`);
        console.log(`Headers:`, Object.keys(headers).reduce((acc, key) => {
          // Completely redact sensitive headers for security
          if (key.toLowerCase().includes('authorization') || key.toLowerCase().includes('key')) {
            acc[key] = '[REDACTED]';
          } else {
            acc[key] = headers[key];
          }
          return acc;
        }, {} as Record<string, string>));

        // Make the API request
        response = await fetch(url, fetchOptions);
        
        // Get response body
        responseBody = await response.text();
        
        // Convert response headers to object
        response.headers.forEach((value, key) => {
          responseHeaders[key] = value;
        });

        const duration = Date.now() - startTime;

        console.log(`Response: ${response.status} ${response.statusText} (${duration}ms)`);
        console.log(`Response headers:`, Object.keys(responseHeaders));
        console.log(`Response body length:`, Math.min(responseBody.length, 1000)); // Limit logged body size

        // Limit response body size for security
        const maxResponseSize = 50000; // 50KB max
        const limitedBody = responseBody.length > maxResponseSize 
          ? responseBody.substring(0, maxResponseSize) + '\n[Response truncated for security]'
          : responseBody;
        
        // Return successful response (don't echo back request headers)
        res.json({
          status: response.status,
          statusText: response.statusText,
          headers: responseHeaders,
          body: limitedBody,
          duration
        });

      } catch (fetchError: any) {
        const duration = Date.now() - startTime;
        
        console.log(`Request failed after ${duration}ms:`, fetchError.message);

        // Handle different types of fetch errors
        let errorMessage = 'Request failed';
        
        if (fetchError.name === 'TimeoutError') {
          errorMessage = 'Request timeout after 30 seconds';
        } else if (fetchError.name === 'AbortError') {
          errorMessage = 'Request was aborted';
        } else if (fetchError.code === 'ENOTFOUND') {
          errorMessage = `DNS lookup failed: ${fetchError.hostname || 'unknown host'}`;
        } else if (fetchError.code === 'ECONNREFUSED') {
          errorMessage = 'Connection refused by target server';
        } else if (fetchError.code === 'ECONNRESET') {
          errorMessage = 'Connection reset by target server';
        } else if (fetchError.message) {
          errorMessage = fetchError.message;
        }

        res.json({
          status: 0,
          statusText: 'Request Failed',
          headers: {},
          body: '',
          duration,
          error: errorMessage
        });
      }

    } catch (error: any) {
      console.error('Admin API test error:', error);
      res.status(500).json({
        error: 'Internal server error',
        status: 500,
        statusText: 'Internal Server Error',
        headers: {},
        body: '',
        duration: 0
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Helper function to generate monthly trends for charts
function generateMonthlyTrends(transactions: any[]) {
  const monthlyData: { [key: string]: { income: number; expenses: number; net: number } } = {};
  
  transactions.forEach(transaction => {
    const date = new Date(transaction.date);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    if (!monthlyData[monthKey]) {
      monthlyData[monthKey] = { income: 0, expenses: 0, net: 0 };
    }
    
    const amount = parseFloat(transaction.amount);
    if (transaction.type === 'income') {
      monthlyData[monthKey].income += amount;
    } else {
      monthlyData[monthKey].expenses += amount;
    }
    monthlyData[monthKey].net = monthlyData[monthKey].income - monthlyData[monthKey].expenses;
  });
  
  return Object.entries(monthlyData)
    .map(([month, data]) => ({
      month,
      ...data
    }))
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-12); // Last 12 months
}
