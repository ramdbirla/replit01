# AI Financial Advisor - System Architecture Document

## Document Information
- **Version**: 1.0
- **Date**: September 18, 2025
- **Author**: Architecture Team
- **Purpose**: Define system design and component overview for AI Financial Advisor

---

## 1. System Overview

### 1.1 Application Purpose
The AI Financial Advisor is a comprehensive financial management platform that provides:
- Automated bank statement analysis
- AI-powered financial advice and recommendations
- Budget planning and tracking
- Debt management strategies
- Interactive financial dashboard

### 1.2 Key Features
- CSV bank statement upload and processing
- Real-time financial analytics and visualization
- Conversational AI financial advisor
- Personalized budget recommendations
- Multi-page responsive web interface
- Secure data handling and processing

### 1.3 Technology Stack Overview
- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Node.js + Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **AI Integration**: Azure OpenAI (GPT-5-Mini)
- **UI Framework**: shadcn/ui + Tailwind CSS
- **File Processing**: Multer + Papa Parse (CSV)

---

## 2. System Architecture

### 2.1 High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Client Tier (Browser)                    │
├─────────────────────────────────────────────────────────────┤
│  React Frontend (Vite)                                     │
│  ├── Pages: Dashboard, Analytics, Budget, Chat, Debt       │
│  ├── Components: Charts, Forms, UI Elements                │
│  ├── State Management: React Query                         │
│  └── Styling: Tailwind CSS + shadcn/ui                     │
└─────────────────────────────────────────────────────────────┘
                             │ HTTP/WebSocket
                             │
┌─────────────────────────────────────────────────────────────┐
│                   Application Tier                          │
├─────────────────────────────────────────────────────────────┤
│  Express.js Server                                         │
│  ├── API Routes: /api/auth, /api/analysis, /api/chat       │
│  ├── Middleware: Authentication, CORS, File Upload         │
│  ├── Services: Financial Analysis, AI Integration          │
│  └── Controllers: Request/Response handling                │
└─────────────────────────────────────────────────────────────┘
                             │
                    ┌────────┴────────┐
                    │                 │
┌───────────────────▼──┐    ┌────────▼────────────┐
│   Data Tier          │    │  External Services  │
│                      │    │                     │
│  PostgreSQL Database │    │  Azure OpenAI API   │
│  ├── Users Table     │    │  ├── GPT-5-Mini     │
│  ├── Transactions    │    │  ├── Chat API       │
│  ├── Analysis Cache  │    │  └── Completions    │
│  └── User Sessions   │    │                     │
└──────────────────────┘    └─────────────────────┘
```

### 2.2 Component Architecture

#### 2.2.1 Frontend Architecture
```
src/
├── components/           # Reusable UI components
│   ├── ui/              # shadcn/ui base components
│   ├── charts/          # Financial data visualization
│   └── forms/           # Input and form components
├── pages/               # Application pages
│   ├── Dashboard.tsx    # Main financial overview
│   ├── Analytics.tsx    # Detailed financial analysis
│   ├── Budget.tsx       # Budget planning interface
│   ├── Chat.tsx         # AI advisor chat interface
│   └── Debt.tsx         # Debt management tools
├── lib/                 # Utility functions and configurations
│   ├── queryClient.ts   # React Query setup
│   ├── utils.ts         # Helper functions
│   └── api.ts           # API communication layer
└── hooks/               # Custom React hooks
```

#### 2.2.2 Backend Architecture
```
server/
├── index.ts             # Application entry point
├── routes.ts            # API route definitions
├── lib/
│   ├── openai.ts        # Azure OpenAI integration
│   └── csvProcessor.ts  # Bank statement processing
├── middleware/
│   ├── auth.ts          # Authentication middleware
│   └── upload.ts        # File upload handling
└── storage.ts           # Database abstraction layer
```

---

## 3. Data Architecture

### 3.1 Database Schema

#### 3.1.1 Core Tables
```sql
-- Users table for authentication
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Transactions from uploaded bank statements
CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    date DATE NOT NULL,
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    category VARCHAR(100),
    type VARCHAR(20) CHECK (type IN ('income', 'expense')),
    account VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cached financial analysis results
CREATE TABLE financial_analysis (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    analysis_type VARCHAR(50) NOT NULL,
    analysis_data JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP
);

-- Chat conversation history
CREATE TABLE conversations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    session_id VARCHAR(255) NOT NULL,
    messages JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 3.2 Data Flow Architecture

#### 3.2.1 File Upload and Processing Flow
```
CSV File Upload → Multer Middleware → Papa Parse → 
Transaction Categorization → Database Storage → 
Analysis Generation → Cache Results
```

#### 3.2.2 AI Chat Flow  
```
User Message → Context Assembly → Azure OpenAI API → 
Response Processing → Database Log → UI Update
```

---

## 4. Security Architecture

### 4.1 Authentication and Authorization
- **Session-based Authentication**: Server-side session management
- **Password Security**: bcrypt hashing with salt
- **API Security**: Request validation and sanitization
- **CORS Configuration**: Controlled cross-origin access

### 4.2 Data Protection
- **Input Validation**: Comprehensive request validation
- **SQL Injection Prevention**: Parameterized queries via Drizzle ORM
- **XSS Protection**: Content Security Policy headers
- **File Upload Security**: Type validation, size limits

### 4.3 Privacy and Compliance
- **Data Encryption**: Sensitive data encryption at rest
- **Access Logging**: Audit trail for data access
- **Data Retention**: Configurable data lifecycle policies
- **Privacy Controls**: User data deletion capabilities

---

## 5. Integration Architecture

### 5.1 External Service Integration

#### 5.1.1 Azure OpenAI Integration
```javascript
// Configuration
{
  endpoint: "https://vibeathon2025.openai.azure.com",
  model: "gpt-5-mini",
  apiVersion: "2024-12-01-preview",
  maxTokens: 2000,
  temperature: 1 (default)
}
```

#### 5.1.2 API Design Pattern
- **RESTful APIs**: Standard HTTP methods and status codes
- **JSON Communication**: Structured data exchange
- **Error Handling**: Consistent error response format
- **Rate Limiting**: API usage controls

### 5.2 Internal Service Communication
- **Service Layer Pattern**: Business logic separation
- **Repository Pattern**: Data access abstraction
- **Event-driven Updates**: Real-time UI updates
- **Caching Strategy**: Performance optimization

---

## 6. Performance Architecture

### 6.1 Frontend Optimization
- **Code Splitting**: Lazy loading of page components
- **Bundle Optimization**: Vite build optimization
- **Caching Strategy**: React Query cache management
- **Image Optimization**: Responsive image loading

### 6.2 Backend Optimization
- **Connection Pooling**: Database connection management
- **Query Optimization**: Efficient database queries
- **Response Caching**: API response caching
- **Async Processing**: Non-blocking operations

### 6.3 Scalability Considerations
- **Horizontal Scaling**: Load balancer ready
- **Database Scaling**: Read replica support
- **CDN Integration**: Static asset delivery
- **Microservice Readiness**: Modular architecture

---

## 7. Deployment Architecture

### 7.1 Environment Structure
```
Development → Staging → Production
    ↓           ↓          ↓
Local DB    Test DB   Prod DB
    ↓           ↓          ↓
Mock APIs   Dev APIs  Prod APIs
```

### 7.2 Infrastructure Components
- **Application Server**: Node.js runtime environment
- **Database Server**: PostgreSQL with connection pooling
- **File Storage**: Local filesystem with cloud-ready design
- **Load Balancer**: Traffic distribution (production)
- **Monitoring**: Application and infrastructure monitoring

---

## 8. Monitoring and Observability

### 8.1 Application Monitoring
- **Performance Metrics**: Response times, throughput
- **Error Tracking**: Exception monitoring and alerting
- **User Analytics**: Usage patterns and behavior
- **Health Checks**: System availability monitoring

### 8.2 Logging Architecture
- **Structured Logging**: JSON format with consistent fields
- **Log Levels**: DEBUG, INFO, WARN, ERROR, FATAL
- **Log Aggregation**: Centralized log collection
- **Audit Logging**: Security and compliance tracking

---

## 9. Disaster Recovery and Backup

### 9.1 Backup Strategy
- **Database Backups**: Daily automated backups
- **File Backups**: User-uploaded data protection
- **Configuration Backups**: Environment and deployment configs
- **Point-in-time Recovery**: Granular recovery options

### 9.2 High Availability
- **Redundancy**: Multi-instance deployment
- **Failover**: Automatic failover mechanisms
- **Load Distribution**: Traffic balancing
- **Recovery Procedures**: Documented recovery processes

---

## 10. Future Architecture Considerations

### 10.1 Planned Enhancements
- **Microservices Migration**: Service decomposition
- **Real-time Features**: WebSocket integration
- **Mobile Applications**: API-first design
- **Advanced Analytics**: Machine learning integration

### 10.2 Technology Evolution
- **Cloud Migration**: AWS/Azure deployment
- **Container Orchestration**: Kubernetes readiness
- **API Gateway**: Central API management
- **Event Streaming**: Apache Kafka integration