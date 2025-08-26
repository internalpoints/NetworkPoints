# Overview

EarnFlow is a financial rewards platform that combines subscription-based services with a referral system and daily login bonuses. Users can earn money through multiple channels: subscription plans with daily bonuses, referring new users for commission, and maintaining login streaks. The application features separate interfaces for regular users and administrators, with comprehensive transaction management including deposits and withdrawals that require admin approval.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for client-side routing with role-based route protection
- **State Management**: TanStack Query for server state management and caching
- **UI Components**: Radix UI primitives with shadcn/ui component library
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **Form Handling**: React Hook Form with Zod validation

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Authentication**: Replit Auth with OpenID Connect integration
- **Session Management**: Express sessions stored in PostgreSQL
- **File Uploads**: Multer middleware for handling payment proof uploads
- **API Design**: RESTful endpoints with consistent error handling

## Data Architecture
- **Database Schema**: 
  - Users table with balance tracking, referral codes, and subscription management
  - Transactions table for deposits, withdrawals, and commission tracking
  - Referrals table linking users to their referrers
  - Daily login tracking for streak bonuses
  - Sessions table for authentication state
- **Data Validation**: Zod schemas shared between frontend and backend
- **Migrations**: Drizzle Kit for database schema management

## Authentication & Authorization
- **Provider**: Replit Auth with OIDC integration
- **Session Storage**: PostgreSQL-backed sessions with configurable TTL
- **Role-based Access**: User and admin role separation with protected routes
- **Security**: HTTPS-only cookies, CSRF protection, and secure session handling

## File Management
- **Upload Handling**: Local file storage with type and size validation
- **Supported Formats**: Images (JPEG, PNG) and PDF files for payment proofs
- **Size Limits**: 5MB maximum file size with server-side validation

# External Dependencies

## Database Services
- **PostgreSQL**: Primary database using Neon serverless PostgreSQL
- **Connection Pooling**: Neon serverless pool for efficient connection management

## Authentication Services
- **Replit Auth**: OpenID Connect authentication provider
- **Session Store**: connect-pg-simple for PostgreSQL session storage

## UI Libraries
- **Radix UI**: Comprehensive set of accessible UI primitives
- **Lucide React**: Icon library for consistent iconography
- **Tailwind CSS**: Utility-first CSS framework for styling

## Development Tools
- **Vite**: Fast build tool with hot module replacement
- **TypeScript**: Type safety across the entire application
- **ESLint/Prettier**: Code quality and formatting tools
- **Drizzle Kit**: Database schema management and migrations