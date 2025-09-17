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

      // Direct transaction insertion (bypassing storage interface for testing)
      console.log('Saving transactions directly to database...');
      const savedTransactions = [];
      
      for (const transaction of result.transactions) {
        try {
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
        } catch (dbError) {
          console.error('Transaction save error:', dbError);
          // Continue with other transactions
        }
      }
      
      console.log('Saved transactions count:', savedTransactions.length);

      // Simple response without AI analysis for testing
      res.json({
        success: true,
        summary: result.summary,
        errors: result.errors,
        transactionCount: savedTransactions.length,
        transactions: savedTransactions.slice(0, 5), // First 5 for verification
        message: 'CSV processing test completed!'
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
      
      // Get user's financial transactions directly from database
      const userTransactions = await db.select().from(transactionsTable).where(eq(transactionsTable.userId, testUserId));
      console.log('Found transactions:', userTransactions.length);
      
      let analysisContext;
      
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

      // Generate monthly trends for complete chart data
      let enhancedAnalysis = analysisContext;
      if (analysisContext && userTransactions.length > 0) {
        const monthlyTrends = generateMonthlyTrends(userTransactions);
        enhancedAnalysis = {
          ...analysisContext,
          monthlyTrends,
          transactionCount: userTransactions.length
        };
      }

      // Generate AI response with financial context
      console.log('Generating AI response...');
      const aiResponse = await generateChatResponse(message, userTransactions, analysisContext);
      console.log('AI response length:', aiResponse.length);

      res.json({
        response: aiResponse,
        hasTransactionData: userTransactions.length > 0,
        transactionCount: userTransactions.length,
        analysis: enhancedAnalysis || null,
        testMode: true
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
      // Get user's financial context
      const transactions = await storage.getTransactionsByUserId(userId);
      let analysisContext;
      
      if (transactions.length > 0) {
        analysisContext = await analyzeSpendingPatterns(transactions);
      }

      // Generate AI response
      const aiResponse = await generateChatResponse(message, transactions, analysisContext);
      
      // Save conversation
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

      res.json({
        response: aiResponse,
        conversationId: conversation?.id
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
