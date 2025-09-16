# Deployment Guide for EarnFlow on Render.com

This guide provides step-by-step instructions to deploy the EarnFlow application on Render.com with a managed PostgreSQL database.

## Prerequisites

- A GitHub account with your code pushed to a repository
- A Render.com account (free tier works)

## One-Click Deploy

1. **Fork/Push this repository** to your GitHub account

2. **Click the Deploy to Render button** (or follow manual steps below)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

## Manual Deployment Steps

### Step 1: Create PostgreSQL Database

1. Log in to [Render Dashboard](https://dashboard.render.com/)
2. Click **New +** → **PostgreSQL**
3. Configure:
   - **Name**: `earnflow-db`
   - **Database**: Leave blank (auto-generated)
   - **User**: Leave blank (auto-generated)
   - **Region**: Select your preferred region
   - **Plan**: Free ($0/month, 90-day expiration)
4. Click **Create Database**
5. Wait for database to be created and note the connection details

### Step 2: Deploy Web Service

1. Click **New +** → **Web Service**
2. Connect your GitHub repository
3. Configure:
   - **Name**: `earnflow`
   - **Region**: Same as your database
   - **Branch**: `main` (or your default branch)
   - **Root Directory**: Leave blank
   - **Runtime**: Node
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Plan**: Free ($0/month)

### Step 3: Configure Environment Variables

In your Web Service settings, go to **Environment** and add:

| Variable | Value | Description |
|----------|-------|-------------|
| `NODE_ENV` | `production` | Sets production mode |
| `DATABASE_URL` | Copy from database dashboard | PostgreSQL connection string |
| `SESSION_SECRET` | Generate a random string | Used for session encryption |
| `ADMIN_USERNAME` | `admin` | Admin login username |
| `ADMIN_PASSWORD` | Generate a strong password | Admin login password |
| `VITE_PAYOUT_ACCOUNT_TITLE` | `Shahzaib Pervaiz` | Payment account title |
| `VITE_PAYOUT_ACCOUNT_NUMBER` | `03418343506` | Payment account number |

**To get DATABASE_URL:**
1. Go to your PostgreSQL database in Render
2. Click on the **Info** tab
3. Copy the **Internal Database URL** (starts with `postgresql://`)

### Step 4: Deploy

1. Click **Save Changes** after adding environment variables
2. The deployment will start automatically
3. Wait for the build to complete (usually 5-10 minutes)
4. Your app will be available at: `https://earnflow.onrender.com`

## Database Migrations

After deployment, the database tables will be created automatically on first run.

If you need to run migrations manually:
1. Go to your Web Service dashboard
2. Click **Shell** tab
3. Run: `npm run db:push`

## Important Notes

### Database Expiration (Free Tier)
- Free PostgreSQL databases expire after 90 days
- You'll receive email notifications before expiration
- To continue, upgrade to a paid plan or recreate the database

### Custom Domain
To use a custom domain:
1. Go to your Web Service settings
2. Click **Custom Domains**
3. Add your domain and follow DNS configuration instructions

### SSL/HTTPS
- Render provides free SSL certificates automatically
- All traffic is served over HTTPS

## Environment Variables Reference

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `NODE_ENV` | Yes | Application environment | `production` |
| `DATABASE_URL` | Yes | PostgreSQL connection string | `postgresql://user:pass@host:5432/db` |
| `SESSION_SECRET` | Yes | Session encryption key | Random 32+ character string |
| `ADMIN_USERNAME` | Yes | Admin login username | `admin` |
| `ADMIN_PASSWORD` | Yes | Admin login password | Strong password |
| `VITE_PAYOUT_ACCOUNT_TITLE` | No | Payment account holder name | `Shahzaib Pervaiz` |
| `VITE_PAYOUT_ACCOUNT_NUMBER` | No | Payment account number | `03418343506` |
| `PORT` | No (auto-set) | Server port | Automatically set by Render |

## Troubleshooting

### Build Failures
- Check the build logs in Render dashboard
- Ensure all dependencies are in `package.json`
- Verify Node version compatibility

### Database Connection Issues
- Ensure DATABASE_URL is correctly set
- Check that web service and database are in the same region
- Verify the database is active and not suspended

### Application Crashes
- Check the logs in Render dashboard
- Ensure all required environment variables are set
- Verify the start command is correct

## Support

For deployment issues:
- Check [Render Documentation](https://render.com/docs)
- Contact support via WhatsApp: 03418343506

## Updating Your App

To deploy updates:
1. Push changes to your GitHub repository
2. Render will automatically deploy if auto-deploy is enabled
3. Or manually trigger a deploy from the Render dashboard

## Monitoring

Monitor your application:
1. Go to your Web Service dashboard
2. Check **Metrics** for performance data
3. View **Logs** for application logs
4. Set up **Health Checks** for uptime monitoring