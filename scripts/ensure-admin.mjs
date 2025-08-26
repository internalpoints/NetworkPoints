// Script to ensure admin user exists in production database
// This runs on deployment to ensure admin access

import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import crypto from 'crypto';
import { promisify } from 'util';

// Configure WebSocket for Neon
neonConfig.webSocketConstructor = ws;

const scryptAsync = promisify(crypto.scrypt);

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString('hex')}.${salt}`;
}

async function ensureAdminUser() {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL not set');
    return;
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  
  try {
    // Check if admin exists
    const checkResult = await pool.query(
      'SELECT id, username, role FROM users WHERE username = $1',
      ['admin']
    );
    
    const hashedPassword = await hashPassword('admin5426');
    
    if (checkResult.rows.length === 0) {
      // Create admin user
      await pool.query(
        `INSERT INTO users (username, email, password, role, balance, "referralCode", "isActive") 
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        ['admin', 'admin@earnflow.com', hashedPassword, 'admin', '0.00', 'ADMIN001', true]
      );
      console.log('Admin user created successfully');
    } else {
      // Update existing admin to ensure correct password and role
      await pool.query(
        'UPDATE users SET password = $1, role = $2 WHERE username = $3',
        [hashedPassword, 'admin', 'admin']
      );
      console.log('Admin user updated successfully');
    }
  } catch (error) {
    console.error('Error ensuring admin user:', error);
  } finally {
    await pool.end();
  }
}

// Run the script
ensureAdminUser().then(() => {
  console.log('Admin user check complete');
  process.exit(0);
}).catch(error => {
  console.error('Script error:', error);
  process.exit(1);
});