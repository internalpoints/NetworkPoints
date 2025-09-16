import {
  users,
  transactions,
  referrals,
  dailyLogins,
  paymentSettings,
  type User,
  type UpsertUser,
  type Transaction,
  type InsertTransaction,
  type Referral,
  type InsertReferral,
  type DailyLogin,
  type InsertDailyLogin,
  type PaymentSettings,
  type InsertPaymentSettings,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and, gte, lte, like, or, isNull, lt } from "drizzle-orm";
import { randomBytes } from "crypto";

// Interface for storage operations
export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByReferralCode(referralCode: string): Promise<User | undefined>;
  createUser(user: { username: string; email?: string; password: string; referredBy?: string }): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserBalance(userId: string, amount: string): Promise<void>;
  updateLoginStreak(userId: string, streak: number, lastLogin: Date): Promise<void>;
  updateUserStatus(userId: string, isActive: boolean): Promise<void>;
  updateUserProfile(userId: string, username: string, email: string, password?: string): Promise<void>;
  getAllUsers(): Promise<User[]>;
  searchUsers(query: string): Promise<User[]>;
  
  // Transaction operations
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  getTransactionsByUser(userId: string): Promise<Transaction[]>;
  getPendingDeposits(): Promise<Transaction[]>;
  getPendingWithdrawals(): Promise<Transaction[]>;
  getPendingSubscriptions(): Promise<any[]>;
  updateUserSubscription(userId: string, plan: string | null, expiresAt: Date | null): Promise<void>;
  getTransaction(id: string): Promise<Transaction | undefined>;
  approveTransaction(transactionId: string, adminId: string, notes?: string): Promise<void>;
  rejectTransaction(transactionId: string, adminId: string, notes?: string): Promise<void>;
  getRecentActivity(userId: string, limit?: number): Promise<Transaction[]>;
  getUserTransactions(userId: string): Promise<any[]>;
  
  // Referral operations
  createReferral(referral: InsertReferral): Promise<Referral>;
  getReferralsByUser(userId: string): Promise<Referral[]>;
  getUserByReferralCode(code: string): Promise<User | undefined>;
  getUserPendingReferrals(userId: string): Promise<any[]>;
  
  // Daily login operations
  createDailyLogin(dailyLogin: InsertDailyLogin): Promise<DailyLogin>;
  getLastDailyLogin(userId: string): Promise<DailyLogin | undefined>;
  getUserDailyLogins(userId: string): Promise<DailyLogin[]>;
  
  // Payment Settings
  getPaymentSettings(): Promise<PaymentSettings | null>;
  updatePaymentSettings(data: InsertPaymentSettings): Promise<void>;
  
  // Admin operations
  getAdminStats(): Promise<{
    totalUsers: number;
    pendingDeposits: number;
    pendingWithdrawals: number;
    totalRevenue: string;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user as User | undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user as User | undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user as User | undefined;
  }

  async getUserByReferralCode(referralCode: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.referralCode, referralCode));
    return user as User | undefined;
  }

  async createUser(userData: { username: string; email?: string; password: string; referredBy?: string }): Promise<User> {
    // Generate referral code
    const referralCode = this.generateReferralCode();
    
    const result = await db
      .insert(users)
      .values({
        username: userData.username,
        email: userData.email,
        password: userData.password,
        referralCode,
        referredBy: userData.referredBy,
        role: 'user',
        balance: '0.00',
        isActive: true,
      })
      .returning();
    return (result as any[])[0] as User;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // Generate referral code if not provided
    if (!userData.referralCode) {
      userData.referralCode = this.generateReferralCode();
    }

    const result = await db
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
    return (result as any[])[0] as User;
  }

  async updateUserBalance(userId: string, amount: string): Promise<void> {
    await db
      .update(users)
      .set({ 
        balance: sql`${users.balance} + ${amount}`,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
  }

  // Payment settings operations
  async getPaymentSettings(): Promise<PaymentSettings | null> {
    const settings = await db.select().from(paymentSettings).limit(1);
    return settings[0] || null;
  }

  async updatePaymentSettings(data: InsertPaymentSettings): Promise<void> {
    const existing = await this.getPaymentSettings();
    if (existing) {
      await db.update(paymentSettings)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(paymentSettings.id, existing.id));
    } else {
      await db.insert(paymentSettings).values(data);
    }
  }

  async activateUserSubscription(userId: string, plan: 'basic' | 'standard' | 'premium'): Promise<void> {
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 1); // 1 month subscription

    await db
      .update(users)
      .set({
        subscriptionPlan: plan,
        subscriptionExpiresAt: expiresAt,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
  }

  async updateLoginStreak(userId: string, streak: number, lastLogin: Date): Promise<void> {
    await db
      .update(users)
      .set({
        loginStreak: streak,
        lastLoginDate: lastLogin,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
  }

  async updateUserProfile(userId: string, username: string, email: string, password?: string): Promise<void> {
    const { randomBytes, scrypt } = await import("crypto");
    const { promisify } = await import("util");
    const scryptAsync = promisify(scrypt);
    
    const updates: any = {
      username,
      email,
      updatedAt: new Date()
    };
    
    if (password) {
      // Hash the password before storing
      const salt = randomBytes(16).toString('hex');
      const buf = (await scryptAsync(password, salt, 64)) as Buffer;
      updates.password = `${buf.toString('hex')}.${salt}`;
    }
    
    await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId));
  }

  async updateUserStatus(userId: string, isActive: boolean): Promise<void> {
    await db
      .update(users)
      .set({
        isActive: isActive,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
  }

  async getAllUsers(): Promise<User[]> {
    const result = await db.select().from(users).orderBy(desc(users.createdAt));
    return result as User[];
  }

  async searchUsers(query: string): Promise<User[]> {
    const result = await db
      .select()
      .from(users)
      .where(sql`${users.username} ILIKE ${'%' + query + '%'} OR ${users.email} ILIKE ${'%' + query + '%'}`)
      .orderBy(desc(users.createdAt));
    return result as User[];
  }

  // Transaction operations
  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const [newTransaction] = await db
      .insert(transactions)
      .values(transaction)
      .returning();
    return newTransaction;
  }

  async getTransactionsByUser(userId: string): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.createdAt));
  }

  async getPendingDeposits(): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(and(
        eq(transactions.type, 'deposit'),
        eq(transactions.status, 'pending')
      ))
      .orderBy(desc(transactions.createdAt));
  }

  async getPendingWithdrawals(): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(and(
        eq(transactions.type, 'withdrawal'),
        eq(transactions.status, 'pending')
      ))
      .orderBy(desc(transactions.createdAt));
  }

  async getPendingSubscriptions(): Promise<any[]> {
    const result = await db
      .select({
        id: transactions.id,
        userId: transactions.userId,
        username: users.username,
        amount: transactions.amount,
        description: transactions.description,
        paymentProofUrl: transactions.paymentProofUrl,
        createdAt: transactions.createdAt
      })
      .from(transactions)
      .innerJoin(users, eq(transactions.userId, users.id))
      .where(and(
        eq(transactions.type, 'deposit'),
        eq(transactions.status, 'pending'),
        like(transactions.description, 'Subscription payment%')
      ))
      .orderBy(desc(transactions.createdAt));
    
    return result.map(row => ({
      ...row,
      plan: row.description?.match(/Subscription payment - (\w+) plan/)?.[1] || 'unknown'
    }));
  }

  async updateUserSubscription(userId: string, plan: string | null, expiresAt: Date | null): Promise<void> {
    await db
      .update(users)
      .set({
        subscriptionPlan: plan,
        subscriptionExpiresAt: expiresAt
      })
      .where(eq(users.id, userId));
  }

  async getTransaction(id: string): Promise<Transaction | undefined> {
    const [transaction] = await db
      .select()
      .from(transactions)
      .where(eq(transactions.id, id));
    return transaction;
  }

  async getUserTransactions(userId: string): Promise<any[]> {
    // Get all transactions including daily logins, referrals, deposits, withdrawals
    const transactionsList = await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.createdAt));

    const dailyLoginsList = await db
      .select()
      .from(dailyLogins)
      .where(eq(dailyLogins.userId, userId))
      .orderBy(desc(dailyLogins.createdAt));

    const referralsList = await db
      .select()
      .from(referrals)
      .where(eq(referrals.referrerId, userId))
      .orderBy(desc(referrals.createdAt));

    // Combine and format all transactions
    const allTransactions = [
      ...transactionsList.map(t => ({
        id: t.id,
        type: t.type,
        amount: t.amount,
        status: t.status,
        description: t.description,
        createdAt: t.createdAt
      })),
      ...dailyLoginsList.map(d => ({
        id: d.id,
        type: 'daily_bonus' as const,
        amount: d.pointsEarned,
        status: 'completed' as const,
        description: `Daily bonus (Streak: ${d.streakDay})`,
        createdAt: d.loginDate || new Date()
      })),
      ...referralsList.map(r => ({
        id: r.id,
        type: 'referral',
        amount: r.commissionAmount,
        status: 'completed',
        description: `Referral commission`,
        createdAt: r.createdAt
      }))
    ];

    // Sort by date descending
    return allTransactions.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async approveTransaction(transactionId: string, adminId: string, notes?: string): Promise<void> {
    const [transaction] = await db
      .select()
      .from(transactions)
      .where(eq(transactions.id, transactionId));

    if (!transaction) throw new Error('Transaction not found');

    await db
      .update(transactions)
      .set({
        status: 'approved',
        processedBy: adminId,
        processedAt: new Date(),
        adminNotes: notes
      })
      .where(eq(transactions.id, transactionId));

    // Update user balance for approved deposits
    if (transaction.type === 'deposit') {
      await this.updateUserBalance(transaction.userId, transaction.amount);
      
      // Check if this is a subscription payment
      if (transaction.description && transaction.description.includes('Subscription payment')) {
        // Extract plan from description (e.g., "Subscription payment - basic plan")
        const planMatch = transaction.description.match(/Subscription payment - (\w+) plan/);
        if (planMatch) {
          const plan = planMatch[1];
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 30); // 30 days subscription
          
          await db
            .update(users)
            .set({
              subscriptionPlan: plan,
              subscriptionExpiresAt: expiresAt
            })
            .where(eq(users.id, transaction.userId));
        }
      }
    }
  }

  async rejectTransaction(transactionId: string, adminId: string, notes?: string): Promise<void> {
    await db
      .update(transactions)
      .set({
        status: 'rejected',
        processedBy: adminId,
        processedAt: new Date(),
        adminNotes: notes
      })
      .where(eq(transactions.id, transactionId));
  }

  async getRecentActivity(userId: string, limit: number = 10): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(and(
        eq(transactions.userId, userId),
        eq(transactions.status, 'approved')
      ))
      .orderBy(desc(transactions.createdAt))
      .limit(limit);
  }

  // Referral operations
  async createReferral(referral: InsertReferral): Promise<Referral> {
    const [newReferral] = await db
      .insert(referrals)
      .values(referral)
      .returning();
    return newReferral;
  }

  async getReferralsByUser(userId: string): Promise<Referral[]> {
    return await db
      .select()
      .from(referrals)
      .where(eq(referrals.referrerId, userId))
      .orderBy(desc(referrals.createdAt));
  }

  async getUserPendingReferrals(userId: string): Promise<any[]> {
    const user = await this.getUser(userId);
    if (!user) return [];

    // Get users who signed up with this user's referral code but haven't subscribed yet
    const result = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        createdAt: users.createdAt
      })
      .from(users)
      .where(and(
        eq(users.referredBy, user.referralCode),
        isNull(users.subscriptionPlan)
      ));

    return result;
  }


  // Daily login operations
  async createDailyLogin(dailyLogin: InsertDailyLogin): Promise<DailyLogin> {
    const [newDailyLogin] = await db
      .insert(dailyLogins)
      .values(dailyLogin)
      .returning();
    return newDailyLogin;
  }

  async getLastDailyLogin(userId: string): Promise<DailyLogin | undefined> {
    const [lastLogin] = await db
      .select()
      .from(dailyLogins)
      .where(eq(dailyLogins.userId, userId))
      .orderBy(desc(dailyLogins.loginDate))
      .limit(1);
    return lastLogin;
  }

  async getUserDailyLogins(userId: string): Promise<DailyLogin[]> {
    return await db
      .select()
      .from(dailyLogins)
      .where(eq(dailyLogins.userId, userId))
      .orderBy(desc(dailyLogins.loginDate));
  }

  // Admin operations
  async getAdminStats(): Promise<{
    totalUsers: number;
    pendingDeposits: number;
    pendingWithdrawals: number;
    totalRevenue: string;
  }> {
    const [userCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(users);

    const [depositCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(transactions)
      .where(and(
        eq(transactions.type, 'deposit'),
        eq(transactions.status, 'pending')
      ));

    const [withdrawalCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(transactions)
      .where(and(
        eq(transactions.type, 'withdrawal'),
        eq(transactions.status, 'pending')
      ));

    const [revenueResult] = await db
      .select({ total: sql<string>`COALESCE(SUM(${transactions.amount}), 0)` })
      .from(transactions)
      .where(and(
        eq(transactions.type, 'deposit'),
        eq(transactions.status, 'approved')
      ));

    return {
      totalUsers: userCount.count,
      pendingDeposits: depositCount.count,
      pendingWithdrawals: withdrawalCount.count,
      totalRevenue: revenueResult.total || '0',
    };
  }

  private generateReferralCode(): string {
    return randomBytes(6).toString('hex').toUpperCase();
  }
}

export const storage = new DatabaseStorage();
