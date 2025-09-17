import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { processCSV } from "./lib/csvProcessor";
import { analyzeSpendingPatterns, generateBudgetRecommendations, generateChatResponse } from "./lib/openai";
import { insertTransactionSchema, insertConversationSchema, type Message } from "@shared/schema";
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
  // Demo user for now - in real app, use proper authentication
  const DEMO_USER_ID = 'demo-user';

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Upload and process CSV bank statements
  app.post('/api/upload-csv', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const csvContent = req.file.buffer.toString('utf8');
      const result = processCSV(csvContent, DEMO_USER_ID);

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
        userId: DEMO_USER_ID,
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
  app.get('/api/analysis', async (req, res) => {
    try {
      const transactions = await storage.getTransactionsByUserId(DEMO_USER_ID);
      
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
  app.get('/api/budget-recommendations', async (req, res) => {
    try {
      const transactions = await storage.getTransactionsByUserId(DEMO_USER_ID);
      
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
  app.post('/api/chat', async (req, res) => {
    try {
      const { message } = req.body;
      
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Get user's financial context
      const transactions = await storage.getTransactionsByUserId(DEMO_USER_ID);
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
      let conversation = await storage.getLatestConversation(DEMO_USER_ID);
      
      if (conversation) {
        // Update existing conversation
        const existingMessages = conversation.messages as Message[];
        const updatedMessages = [...existingMessages, ...conversationMessages];
        conversation = await storage.updateConversation(conversation.id, updatedMessages);
      } else {
        // Create new conversation
        conversation = await storage.createConversation({
          userId: DEMO_USER_ID,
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
  app.get('/api/conversations', async (req, res) => {
    try {
      const conversations = await storage.getConversationsByUserId(DEMO_USER_ID);
      res.json(conversations);
    } catch (error) {
      console.error('Get conversations error:', error);
      res.status(500).json({ error: 'Failed to fetch conversations' });
    }
  });

  // Get transactions
  app.get('/api/transactions', async (req, res) => {
    try {
      const { startDate, endDate, limit = '100' } = req.query;
      
      let transactions;
      if (startDate && endDate) {
        transactions = await storage.getTransactionsByUserIdAndDateRange(
          DEMO_USER_ID,
          new Date(startDate as string),
          new Date(endDate as string)
        );
      } else {
        transactions = await storage.getTransactionsByUserId(DEMO_USER_ID);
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
