import { storage } from "./storage";
import { hashPassword } from "./auth";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

export async function initializeDatabase() {
  try {
    // Check if admin user exists
    const existingAdmin = await storage.getUserByUsername("admin");
    
    if (!existingAdmin) {
      console.log("Creating admin user...");
      
      // Hash the admin password
      const hashedPassword = await hashPassword("admin5426");
      
      // Create admin user with proper role
      const result = await db
        .insert(users)
        .values({
          username: "admin",
          email: "admin@earnflow.com",
          password: hashedPassword,
          referralCode: "ADMIN001",
          role: 'admin',
          balance: '0.00',
          isActive: true,
        })
        .returning();
      
      console.log("Admin user created successfully");
    } else {
      // Update existing admin user password if needed
      const hashedPassword = await hashPassword("admin5426");
      
      await db
        .update(users)
        .set({ 
          password: hashedPassword,
          role: 'admin'
        })
        .where(eq(users.username, "admin"));
      
      console.log("Admin user updated successfully");
    }
  } catch (error) {
    console.error("Database initialization error:", error);
    // Don't throw - allow app to continue even if initialization fails
  }
}