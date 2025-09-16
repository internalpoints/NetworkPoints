import type { Express } from "express";
import { createServer, type Server } from "http";

declare module "express-session" {
  interface SessionData {
    adminUser?: { username: string; role: string };
  }
}
import multer from "multer";
import path from "path";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./auth";
import { initializeDatabase } from "./initDatabase";
import { insertTransactionSchema } from "@shared/schema";
import { z } from "zod";

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images and PDF files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize database with admin user
  await initializeDatabase();
  
  // Serve uploaded files statically
  const path = await import('path');
  app.use('/uploads', (req, res, next) => {
    const fs = require('fs');
    const filePath = path.join(process.cwd(), 'uploads', req.path);
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      res.status(404).send('File not found');
    }
  });

  // Auth middleware
  await setupAuth(app);

  // Simple admin login route
  app.post('/api/admin/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      
      // Check admin credentials from environment variables
      const adminUsername = process.env.ADMIN_USERNAME || 'admin';
      const adminPassword = process.env.ADMIN_PASSWORD || 'admin5426';
      
      if (username === adminUsername && password === adminPassword) {
        // Create admin session
        req.session.adminUser = { username: 'admin', role: 'admin' };
        res.json({ success: true, user: { username: 'admin', role: 'admin' } });
      } else {
        res.status(401).json({ message: 'Invalid admin credentials' });
      }
    } catch (error) {
      console.error('Admin login error:', error);
      res.status(500).json({ message: 'Admin login failed' });
    }
  });

  // Admin logout route
  app.post('/api/admin/logout', (req, res) => {
    delete req.session.adminUser;
    res.json({ success: true });
  });

  // Get admin session
  app.get('/api/admin/user', (req, res) => {
    if (req.session.adminUser) {
      res.json(req.session.adminUser);
    } else {
      res.status(401).json({ message: 'Not logged in as admin' });
    }
  });

  // Daily login bonus
  app.post('/api/daily-login', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if user has an active subscription
      if (!user.subscriptionPlan || !user.subscriptionExpiresAt) {
        return res.status(403).json({ message: "You need an active subscription to claim daily bonuses" });
      }

      // Check if subscription is still active
      const now = new Date();
      if (new Date(user.subscriptionExpiresAt) < now) {
        return res.status(403).json({ message: "Your subscription has expired. Please renew to claim daily bonuses" });
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const lastLogin = await storage.getLastDailyLogin(userId);
      
      let canClaim = true;
      let newStreak = 1;
      
      if (lastLogin && lastLogin.loginDate) {
        const lastLoginDate = new Date(lastLogin.loginDate);
        lastLoginDate.setHours(0, 0, 0, 0);
        
        // Check if already claimed today
        if (lastLoginDate.getTime() === today.getTime()) {
          canClaim = false;
        } else {
          // Check if consecutive day
          const yesterday = new Date(today);
          yesterday.setDate(yesterday.getDate() - 1);
          
          if (lastLoginDate.getTime() === yesterday.getTime()) {
            newStreak = lastLogin.streakDay + 1;
          }
        }
      }

      if (!canClaim) {
        return res.status(400).json({ message: "Daily bonus already claimed today" });
      }

      // Calculate points based on streak (more points for longer streaks)
      let points = 0.33; // Base points (~$10 over 30 days)
      if (newStreak >= 7) points *= 1.5;
      if (newStreak >= 14) points *= 2;
      if (newStreak >= 30) points *= 3;

      // Create daily login record
      await storage.createDailyLogin({
        userId,
        loginDate: new Date(),
        pointsEarned: points.toFixed(2),
        streakDay: newStreak
      });

      // Update user balance and streak
      await storage.updateUserBalance(userId, points.toFixed(2));
      await storage.updateLoginStreak(userId, newStreak, new Date());

      // Create transaction record
      await storage.createTransaction({
        userId,
        type: 'daily_bonus',
        amount: points.toFixed(2),
        status: 'approved',
        description: `Daily login bonus - Day ${newStreak}`
      });

      res.json({ 
        message: "Daily bonus claimed!", 
        points: points.toFixed(2),
        streak: newStreak
      });
    } catch (error) {
      console.error("Daily login error:", error);
      res.status(500).json({ message: "Failed to claim daily bonus" });
    }
  });

  // Investment plans with formula: Daily = 5% of investment, Total = 1.5x investment
  app.get('/api/subscription-plans', (req, res) => {
    const investmentTiers = [1000, 2000, 3000, 4000, 5000, 10000, 20000, 30000, 40000, 50000];
    
    const plans = investmentTiers.map(investment => {
      const dailyEarning = investment * 0.05; // 5% daily
      const totalEarning = investment * 1.5; // 1.5x total return
      const duration = Math.ceil(totalEarning / dailyEarning); // Days to reach total
      
      return {
        id: `plan_${investment}`,
        name: `$${investment.toLocaleString()} Plan`,
        price: investment,
        dailyBonus: dailyEarning,
        totalReturn: totalEarning,
        duration: duration,
        features: [
          `Investment: $${investment.toLocaleString()}`,
          `Daily Earning: $${dailyEarning.toLocaleString()}`,
          `Total Return: $${totalEarning.toLocaleString()}`,
          `${duration}-day duration`,
          '5% daily returns',
          '150% total ROI'
        ],
        popular: investment === 5000 || investment === 10000
      };
    });
    
    res.json(plans);
  });

  // Subscribe to plan
  app.post('/api/subscribe', isAuthenticated, upload.single('paymentProof'), async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { plan } = req.body;
      
      // Extract amount from plan ID (e.g., 'plan_1000' -> 1000)
      const amount = parseInt(plan.replace('plan_', ''), 10);
      
      if (!amount || isNaN(amount)) {
        return res.status(400).json({ message: "Invalid investment plan" });
      }
      
      // Validate amount is in allowed tiers
      const allowedAmounts = [1000, 2000, 3000, 4000, 5000, 10000, 20000, 30000, 40000, 50000];
      if (!allowedAmounts.includes(amount)) {
        return res.status(400).json({ message: "Invalid investment amount" });
      }

      // Create deposit transaction for subscription
      const transaction = await storage.createTransaction({
        userId,
        type: 'deposit',
        amount: amount.toString(),
        status: 'pending',
        description: `Subscription payment - ${plan} plan`,
        paymentProofUrl: req.file?.path
      });

      res.json({ message: "Subscription payment submitted for approval", transactionId: transaction.id });
    } catch (error) {
      console.error("Subscription error:", error);
      res.status(500).json({ message: "Subscription failed" });
    }
  });

  // Deposit routes
  app.post('/api/deposit', isAuthenticated, upload.single('paymentProof'), async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { amount, description } = req.body;
      
      if (!amount || parseFloat(amount) <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }

      const transaction = await storage.createTransaction({
        userId,
        type: 'deposit',
        amount: parseFloat(amount).toFixed(2),
        status: 'pending',
        description: description || 'Manual deposit',
        paymentProofUrl: req.file?.path
      });

      res.json({ message: "Deposit submitted for approval", transactionId: transaction.id });
    } catch (error) {
      console.error("Deposit error:", error);
      res.status(500).json({ message: "Deposit failed" });
    }
  });

  // Withdrawal routes
  app.post('/api/withdraw', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { amount, bankDetails } = req.body;
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const withdrawAmount = parseFloat(amount);
      const userBalance = parseFloat(user.balance);

      if (withdrawAmount < 15) {
        return res.status(400).json({ message: "Minimum withdrawal amount is $15" });
      }

      if (withdrawAmount > userBalance) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      // Deduct amount from user balance immediately (will be refunded if rejected)
      await storage.updateUserBalance(userId, (-withdrawAmount).toFixed(2));

      const transaction = await storage.createTransaction({
        userId,
        type: 'withdrawal',
        amount: withdrawAmount.toFixed(2),
        status: 'pending',
        description: `Withdrawal request - $${withdrawAmount}`,
        bankDetails
      });

      res.json({ message: "Withdrawal request submitted", transactionId: transaction.id });
    } catch (error) {
      console.error("Withdrawal error:", error);
      res.status(500).json({ message: "Withdrawal failed" });
    }
  });

  // Get user transactions
  app.get('/api/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const transactions = await storage.getTransactionsByUser(userId);
      res.json(transactions);
    } catch (error) {
      console.error("Get transactions error:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Get recent activity
  app.get('/api/recent-activity', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const activity = await storage.getRecentActivity(userId, 10);
      res.json(activity);
    } catch (error) {
      console.error("Get recent activity error:", error);
      res.status(500).json({ message: "Failed to fetch recent activity" });
    }
  });

  // Get comprehensive transaction history
  app.get('/api/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const transactions = await storage.getUserTransactions(userId);
      res.json(transactions);
    } catch (error) {
      console.error("Get transactions error:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Referral routes
  app.get('/api/referrals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const completedReferrals = await storage.getReferralsByUser(userId);
      const pendingReferrals = await storage.getUserPendingReferrals(userId);
      res.json({ 
        completed: completedReferrals,
        pending: pendingReferrals,
        totalCount: completedReferrals.length,
        pendingCount: pendingReferrals.length
      });
    } catch (error) {
      console.error("Get referrals error:", error);
      res.status(500).json({ message: "Failed to fetch referrals" });
    }
  });

  // Payment settings routes
  app.get('/api/admin/payment-settings', isAuthenticated, async (req: any, res) => {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const settings = await storage.getPaymentSettings();
      res.json(settings || {
        bankName: 'Easypaisa',
        accountTitle: 'Shahzaib Pervaiz',
        accountNumber: '03418343506',
        additionalInfo: ''
      });
    } catch (error) {
      console.error('Get payment settings error:', error);
      res.status(500).json({ message: "Failed to fetch payment settings" });
    }
  });

  app.post('/api/admin/payment-settings', isAuthenticated, async (req: any, res) => {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      await storage.updatePaymentSettings(req.body);
      res.json({ message: "Payment settings updated" });
    } catch (error) {
      console.error('Update payment settings error:', error);
      res.status(500).json({ message: "Failed to update payment settings" });
    }
  });

  // Admin routes
  app.get('/api/admin/stats', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Get admin stats error:", error);
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  app.get('/api/admin/users', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { search } = req.query;
      const users = search 
        ? await storage.searchUsers(search as string)
        : await storage.getAllUsers();
      
      res.json(users);
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get('/api/admin/deposits', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const deposits = await storage.getPendingDeposits();
      res.json(deposits);
    } catch (error) {
      console.error("Get pending deposits error:", error);
      res.status(500).json({ message: "Failed to fetch pending deposits" });
    }
  });

  app.get('/api/admin/withdrawals', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const withdrawals = await storage.getPendingWithdrawals();
      res.json(withdrawals);
    } catch (error) {
      console.error("Get pending withdrawals error:", error);
      res.status(500).json({ message: "Failed to fetch pending withdrawals" });
    }
  });

  // Get pending subscription requests
  app.get('/api/admin/pending-subscriptions', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const pendingSubscriptions = await storage.getPendingSubscriptions();
      res.json(pendingSubscriptions);
    } catch (error) {
      console.error("Get pending subscriptions error:", error);
      res.status(500).json({ message: "Failed to fetch pending subscriptions" });
    }
  });

  // Manage user subscription
  app.post('/api/admin/user-subscription/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { id: userId } = req.params;
      const { plan, action } = req.body;

      if (action === 'activate' && plan) {
        await storage.updateUserSubscription(userId, plan, new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
        res.json({ message: "Subscription activated" });
      } else if (action === 'deactivate') {
        await storage.updateUserSubscription(userId, null, null);
        res.json({ message: "Subscription deactivated" });
      } else {
        res.status(400).json({ message: "Invalid action" });
      }
    } catch (error) {
      console.error("Update user subscription error:", error);
      res.status(500).json({ message: "Failed to update subscription" });
    }
  });

  app.post('/api/admin/approve-transaction/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { id } = req.params;
      const { notes } = req.body;

      await storage.approveTransaction(id, user.id, notes);
      res.json({ message: "Transaction approved" });
    } catch (error) {
      console.error("Approve transaction error:", error);
      res.status(500).json({ message: "Failed to approve transaction" });
    }
  });

  app.post('/api/admin/reject-transaction/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { id } = req.params;
      const { notes } = req.body;

      await storage.rejectTransaction(id, user.id, notes);
      res.json({ message: "Transaction rejected" });
    } catch (error) {
      console.error("Reject transaction error:", error);
      res.status(500).json({ message: "Failed to reject transaction" });
    }
  });

  app.post('/api/admin/add-points', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId, amount, description } = req.body;

      await storage.updateUserBalance(userId, amount);
      
      await storage.createTransaction({
        userId,
        type: 'daily_bonus', // Using daily_bonus type for manual additions
        amount,
        status: 'approved',
        description: description || 'Manual points addition by admin'
      });

      res.json({ message: "Points added successfully" });
    } catch (error) {
      console.error("Add points error:", error);
      res.status(500).json({ message: "Failed to add points" });
    }
  });

  // Admin subtract points
  app.post('/api/admin/subtract-points', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId, amount, description } = req.body;
      const negativeAmount = `-${amount}`;

      await storage.updateUserBalance(userId, negativeAmount);
      
      await storage.createTransaction({
        userId,
        type: 'withdrawal',
        amount: amount,
        status: 'approved',
        description: description || 'Manual points removal by admin'
      });

      res.json({ message: "Points removed successfully" });
    } catch (error) {
      console.error("Subtract points error:", error);
      res.status(500).json({ message: "Failed to subtract points" });
    }
  });

  // Admin toggle user status
  app.post('/api/admin/update-user/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId } = req.params;
      const { username, email, password } = req.body;

      if (!username || !email) {
        return res.status(400).json({ message: "Username and email are required" });
      }

      await storage.updateUserProfile(userId, username, email, password);

      res.json({ message: "User updated successfully" });
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.post('/api/admin/toggle-user-status', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId, isActive } = req.body;
      
      await storage.updateUserStatus(userId, isActive);

      res.json({ message: `User ${isActive ? 'activated' : 'suspended'} successfully` });
    } catch (error) {
      console.error("Toggle user status error:", error);
      res.status(500).json({ message: "Failed to update user status" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
