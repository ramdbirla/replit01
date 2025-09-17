import { 
  type User, type InsertUser, type Transaction, type InsertTransaction,
  type Conversation, type InsertConversation, type FinancialAnalysis, 
  type InsertFinancialAnalysis, type Message 
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Transaction methods
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  createTransactions(transactions: InsertTransaction[]): Promise<Transaction[]>;
  getTransactionsByUserId(userId: string): Promise<Transaction[]>;
  getTransactionsByUserIdAndDateRange(userId: string, startDate: Date, endDate: Date): Promise<Transaction[]>;
  
  // Conversation methods
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  updateConversation(id: string, messages: Message[]): Promise<Conversation | undefined>;
  getConversationsByUserId(userId: string): Promise<Conversation[]>;
  getLatestConversation(userId: string): Promise<Conversation | undefined>;
  
  // Financial analysis methods
  createFinancialAnalysis(analysis: InsertFinancialAnalysis): Promise<FinancialAnalysis>;
  getFinancialAnalysesByUserId(userId: string): Promise<FinancialAnalysis[]>;
  getLatestAnalysis(userId: string, analysisType: string): Promise<FinancialAnalysis | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private transactions: Map<string, Transaction>;
  private conversations: Map<string, Conversation>;
  private financialAnalyses: Map<string, FinancialAnalysis>;

  constructor() {
    this.users = new Map();
    this.transactions = new Map();
    this.conversations = new Map();
    this.financialAnalyses = new Map();
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id, createdAt: new Date() };
    this.users.set(id, user);
    return user;
  }

  // Transaction methods
  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const id = randomUUID();
    const transaction: Transaction = { 
      ...insertTransaction, 
      id, 
      category: insertTransaction.category || null,
      balance: insertTransaction.balance || null,
      createdAt: new Date() 
    };
    this.transactions.set(id, transaction);
    return transaction;
  }

  async createTransactions(insertTransactions: InsertTransaction[]): Promise<Transaction[]> {
    const transactions = insertTransactions.map(insertTransaction => {
      const id = randomUUID();
      const transaction: Transaction = { 
        ...insertTransaction, 
        id, 
        category: insertTransaction.category || null,
        balance: insertTransaction.balance || null,
        createdAt: new Date() 
      };
      this.transactions.set(id, transaction);
      return transaction;
    });
    return transactions;
  }

  async getTransactionsByUserId(userId: string): Promise<Transaction[]> {
    return Array.from(this.transactions.values())
      .filter(transaction => transaction.userId === userId)
      .sort((a, b) => new Date(b.date!).getTime() - new Date(a.date!).getTime());
  }

  async getTransactionsByUserIdAndDateRange(userId: string, startDate: Date, endDate: Date): Promise<Transaction[]> {
    return Array.from(this.transactions.values())
      .filter(transaction => 
        transaction.userId === userId &&
        new Date(transaction.date!) >= startDate &&
        new Date(transaction.date!) <= endDate
      )
      .sort((a, b) => new Date(b.date!).getTime() - new Date(a.date!).getTime());
  }

  // Conversation methods
  async createConversation(insertConversation: InsertConversation): Promise<Conversation> {
    const id = randomUUID();
    const now = new Date();
    const conversation: Conversation = { 
      ...insertConversation, 
      id, 
      createdAt: now,
      updatedAt: now
    };
    this.conversations.set(id, conversation);
    return conversation;
  }

  async updateConversation(id: string, messages: Message[]): Promise<Conversation | undefined> {
    const conversation = this.conversations.get(id);
    if (!conversation) return undefined;
    
    const updatedConversation: Conversation = {
      ...conversation,
      messages,
      updatedAt: new Date()
    };
    
    this.conversations.set(id, updatedConversation);
    return updatedConversation;
  }

  async getConversationsByUserId(userId: string): Promise<Conversation[]> {
    return Array.from(this.conversations.values())
      .filter(conversation => conversation.userId === userId)
      .sort((a, b) => new Date(b.updatedAt!).getTime() - new Date(a.updatedAt!).getTime());
  }

  async getLatestConversation(userId: string): Promise<Conversation | undefined> {
    const conversations = await this.getConversationsByUserId(userId);
    return conversations[0];
  }

  // Financial analysis methods
  async createFinancialAnalysis(insertAnalysis: InsertFinancialAnalysis): Promise<FinancialAnalysis> {
    const id = randomUUID();
    const analysis: FinancialAnalysis = { 
      ...insertAnalysis, 
      id, 
      createdAt: new Date() 
    };
    this.financialAnalyses.set(id, analysis);
    return analysis;
  }

  async getFinancialAnalysesByUserId(userId: string): Promise<FinancialAnalysis[]> {
    return Array.from(this.financialAnalyses.values())
      .filter(analysis => analysis.userId === userId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getLatestAnalysis(userId: string, analysisType: string): Promise<FinancialAnalysis | undefined> {
    return Array.from(this.financialAnalyses.values())
      .filter(analysis => analysis.userId === userId && analysis.analysisType === analysisType)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())[0];
  }
}

export const storage = new MemStorage();
