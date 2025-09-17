import { 
  type User, type UpsertUser, type InsertUser, type Transaction, type InsertTransaction,
  type Conversation, type InsertConversation, type FinancialAnalysis, 
  type InsertFinancialAnalysis, type Message, type InsertConsentAudit, type ConsentAudit,
  users, transactions, conversations, financialAnalysis, consentAudit, CURRENT_CONSENT_VERSION
} from "@shared/schema";
import { randomUUID } from "crypto";
import { and, eq, desc, between } from "drizzle-orm";
import { db } from "./db";

export interface IStorage {
  // User methods (updated for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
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
  
  // Consent methods
  updateUserConsent(userId: string, consentVersion: string): Promise<User | undefined>;
  hasValidConsent(userId: string): Promise<boolean>;
  createConsentAuditLog(audit: InsertConsentAudit): Promise<ConsentAudit>;
  getConsentHistory(userId: string): Promise<ConsentAudit[]>;
}

// Legacy MemStorage class kept for reference - using PostgresStorage now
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

  async upsertUser(userData: UpsertUser): Promise<User> {
    const existingUser = this.users.get(userData.id!);
    if (existingUser) {
      const updatedUser: User = {
        ...existingUser,
        ...userData,
        updatedAt: new Date(),
      };
      this.users.set(userData.id!, updatedUser);
      return updatedUser;
    } else {
      const newUser: User = {
        ...userData,
        id: userData.id!,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.users.set(userData.id!, newUser);
      return newUser;
    }
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id, createdAt: new Date(), updatedAt: new Date() };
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
  
  // Consent methods
  async updateUserConsent(userId: string, consentVersion: string): Promise<User | undefined> {
    const user = this.users.get(userId);
    if (!user) return undefined;
    
    const updatedUser: User = {
      ...user,
      consentVersion,
      consentTimestamp: new Date(),
      updatedAt: new Date()
    };
    
    this.users.set(userId, updatedUser);
    return updatedUser;
  }
  
  async hasValidConsent(userId: string): Promise<boolean> {
    const user = this.users.get(userId);
    return user?.consentVersion === CURRENT_CONSENT_VERSION;
  }
  
  async createConsentAuditLog(insertAudit: InsertConsentAudit): Promise<ConsentAudit> {
    const id = randomUUID();
    const audit: ConsentAudit = {
      ...insertAudit,
      id,
      createdAt: new Date()
    };
    return audit; // In-memory version doesn't persist audit logs
  }
  
  async getConsentHistory(userId: string): Promise<ConsentAudit[]> {
    return []; // In-memory version doesn't persist audit logs
  }
}

export class PostgresStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    // This method is kept for compatibility but may not be needed with Replit Auth
    const result = await db.select().from(users).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  // Transaction methods
  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const result = await db.insert(transactions).values(insertTransaction).returning();
    return result[0];
  }

  async createTransactions(insertTransactions: InsertTransaction[]): Promise<Transaction[]> {
    if (insertTransactions.length === 0) return [];
    const result = await db.insert(transactions).values(insertTransactions).returning();
    return result;
  }

  async getTransactionsByUserId(userId: string): Promise<Transaction[]> {
    return await db.select().from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.date));
  }

  async getTransactionsByUserIdAndDateRange(userId: string, startDate: Date, endDate: Date): Promise<Transaction[]> {
    return await db.select().from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          between(transactions.date, startDate, endDate)
        )
      )
      .orderBy(desc(transactions.date));
  }

  // Conversation methods
  async createConversation(insertConversation: InsertConversation): Promise<Conversation> {
    const result = await db.insert(conversations).values(insertConversation).returning();
    return result[0];
  }

  async updateConversation(id: string, messages: Message[]): Promise<Conversation | undefined> {
    const result = await db.update(conversations)
      .set({ 
        messages: messages as any, // JSON field
        updatedAt: new Date()
      })
      .where(eq(conversations.id, id))
      .returning();
    return result[0];
  }

  async getConversationsByUserId(userId: string): Promise<Conversation[]> {
    return await db.select().from(conversations)
      .where(eq(conversations.userId, userId))
      .orderBy(desc(conversations.updatedAt));
  }

  async getLatestConversation(userId: string): Promise<Conversation | undefined> {
    const result = await db.select().from(conversations)
      .where(eq(conversations.userId, userId))
      .orderBy(desc(conversations.updatedAt))
      .limit(1);
    return result[0];
  }

  // Financial analysis methods
  async createFinancialAnalysis(insertAnalysis: InsertFinancialAnalysis): Promise<FinancialAnalysis> {
    const result = await db.insert(financialAnalysis).values(insertAnalysis).returning();
    return result[0];
  }

  async getFinancialAnalysesByUserId(userId: string): Promise<FinancialAnalysis[]> {
    return await db.select().from(financialAnalysis)
      .where(eq(financialAnalysis.userId, userId))
      .orderBy(desc(financialAnalysis.createdAt));
  }

  async getLatestAnalysis(userId: string, analysisType: string): Promise<FinancialAnalysis | undefined> {
    const result = await db.select().from(financialAnalysis)
      .where(
        and(
          eq(financialAnalysis.userId, userId),
          eq(financialAnalysis.analysisType, analysisType)
        )
      )
      .orderBy(desc(financialAnalysis.createdAt))
      .limit(1);
    return result[0];
  }
  
  // Consent methods for PostgreSQL
  async updateUserConsent(userId: string, consentVersion: string): Promise<User | undefined> {
    const result = await db.update(users)
      .set({ 
        consentVersion,
        consentTimestamp: new Date(),
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    return result[0];
  }
  
  async hasValidConsent(userId: string): Promise<boolean> {
    const result = await db.select({ consentVersion: users.consentVersion })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return result[0]?.consentVersion === CURRENT_CONSENT_VERSION;
  }
  
  async createConsentAuditLog(insertAudit: InsertConsentAudit): Promise<ConsentAudit> {
    const result = await db.insert(consentAudit).values(insertAudit).returning();
    return result[0];
  }
  
  async getConsentHistory(userId: string): Promise<ConsentAudit[]> {
    return await db.select().from(consentAudit)
      .where(eq(consentAudit.userId, userId))
      .orderBy(desc(consentAudit.createdAt));
  }
}

// Export the PostgreSQL-based storage instead of MemStorage
export const storage = new PostgresStorage();
