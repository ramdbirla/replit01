# AI Financial Advisor Chatbot

## Overview

This is a full-stack AI-powered financial advisor application that analyzes bank statements to provide personalized budgeting, investment advice, and loan repayment strategies. The application allows users to upload CSV bank statements, processes them through AI models, and presents insights through an interactive dashboard and conversational chat interface.

The system is designed as a financial literacy and advisory tool, combining automated transaction categorization with AI-generated recommendations for spending optimization, budget planning, and debt management strategies.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, built using Vite for development and bundling
- **UI System**: shadcn/ui component library with Radix UI primitives and Tailwind CSS
- **Styling**: Custom design system optimized for financial applications with trust-focused color palette (deep blue primary, financial green/red accents)
- **State Management**: React Query (@tanstack/react-query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Charts**: Recharts library for financial data visualization (bar charts, pie charts, line charts)

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ES modules
- **File Processing**: Multer for CSV file uploads with memory storage, Papa Parse for CSV parsing
- **AI Integration**: OpenAI GPT integration for financial analysis and chat responses
- **Session Management**: In-memory storage initially, designed to scale to database persistence

### Data Storage Solutions
- **Database**: PostgreSQL configured through Drizzle ORM with Neon serverless adapter
- **Schema Design**: 
  - Users table for authentication
  - Transactions table for processed bank statement data
  - Conversations table for chat history with JSON message storage
  - Financial analysis table for storing AI-generated insights
- **File Storage**: Memory-based initially, configured for future S3/cloud storage integration

### Authentication and Authorization
- **Current State**: Demo user system for development
- **Planned**: JWT-based authentication with bcrypt password hashing
- **Session Management**: Server-side session storage planned with connect-pg-simple

### AI and Data Processing Pipeline
- **Transaction Processing**: 
  - CSV parsing with bank format detection (Chase, Bank of America, generic formats)
  - Automatic transaction categorization using rule-based + AI model approach
  - Merchant name normalization and deduplication
- **AI Analysis Engine**:
  - Spending pattern analysis with category breakdown
  - Budget recommendations using 50/30/20 rule with adaptive adjustments
  - Loan repayment strategy calculations (avalanche/snowball methods)
  - Investment suggestions with educational disclaimers
- **Chat Interface**: Conversational AI for answering financial questions based on user's transaction data

## External Dependencies

### Core Dependencies
- **Database**: Neon PostgreSQL serverless database with connection pooling
- **AI Services**: OpenAI API (GPT-5) for financial analysis and chat responses
- **File Processing**: Papa Parse for CSV parsing, Multer for file uploads

### UI and Visualization
- **Component Library**: Radix UI primitives for accessible components
- **Styling**: Tailwind CSS with custom financial application theme
- **Charts**: Recharts for responsive financial data visualization
- **Icons**: Lucide React icon library

### Development Tools
- **Build System**: Vite with React plugin and TypeScript support
- **Database ORM**: Drizzle with PostgreSQL dialect and migrations
- **Validation**: Zod for runtime type validation and schema definitions
- **Development**: tsx for TypeScript execution, ESBuild for production builds

### Planned Integrations
- **Cloud Storage**: AWS S3 or similar for bank statement file storage
- **Security**: Virus scanning service for uploaded files
- **Email**: Email service for notifications and verification
- **Analytics**: User analytics for application improvement

## Recent Features

### Reports Feature (September 2025)
- **PDF Generation**: Implemented downloadable PDF reports for Income, Expenses, Investments, and Loans using jsPDF and jsPDF-autotable libraries
- **Navigation**: Added Reports option to the main navigation menu in the sidebar
- **Report Types**: Four comprehensive report types:
  - Income Report: Monthly income breakdown, trends, and savings rate analysis
  - Expenses Report: Category-wise spending analysis and budget comparison
  - Investments Report: Portfolio overview with performance metrics and returns
  - Loans Report: Outstanding debt summary with payment schedules and interest rates
- **User Experience**: Professional financial report layout with company branding, current date, summary statistics, and detailed data tables
- **Error Handling**: Robust error handling with user-friendly toast notifications for success and failure states
- **Mock Data**: Uses realistic financial data for demonstration purposes with proper formatting and calculations