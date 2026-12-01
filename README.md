# Orouwan - Premium Bedsheets & Home Decor E-Commerce Platform

A full-stack, enterprise-grade e-commerce platform for premium bedsheets, home decor, and luxury living in Bangladesh, built with Next.js 16, NestJS 11, and PostgreSQL.

![Tech Stack](https://img.shields.io/badge/Next.js-16.2-black) ![NestJS](https://img.shields.io/badge/NestJS-11-e0234e) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791) ![Prisma](https://img.shields.io/badge/Prisma-7-2d3748) ![React](https://img.shields.io/badge/React-19-61dafb) ![AI Powered](https://img.shields.io/badge/AI-SambaNova%20%26%20Groq-8A2BE2)

## 📋 Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Prerequisites](#-prerequisites)
- [Installation & Setup](#-installation--setup)
- [Environment Configuration](#-environment-configuration)
- [Database Setup](#-database-setup)
- [Running the Application](#-running-the-application)
- [Default Credentials](#-default-credentials)
- [Project Structure](#-project-structure)
- [API Documentation](#-api-documentation)
- [Development Guidelines](#-development-guidelines)
- [Deployment](#-deployment)
- [Troubleshooting](#-troubleshooting)
- [Contributing](#-contributing)
- [License](#-license)

## ✨ Features

### Admin Panel
- 📊 Dashboard with analytics and insights
- 👥 Employee management with departments & designations
- 🏷️ Product catalog management with variants (colors, sizes, fabrics)
- 📦 Inventory & stock management with barcode/SKU generation system
- 🎨 Category, subcategory, and attribute management
- 🎯 Size charts management per category
- 🎨 Color management system
- 🧵 Fabric material management
- 🛍️ Order management and tracking
- 🖼️ Banner management (homepage, collection pages)
- 💬 Promotional popup management
- 💰 Advanced discount system (percentage, fixed, BOGO, tiered, cart total, first order)
- 🎁 First-order coupon enforcement system
- 🚚 Multi-zone shipping settings configuration
- 🗑️ Soft delete and trash management with recovery
- 📨 Contact messages management
- 📈 Homepage content management

### User Storefront
- 🛍️ Product browsing with O(1) instant search and advanced filtering
- 🛒 Session-based shopping cart with real-time updates
- 💳 Multi-step checkout with dynamic multi-zone shipping calculation
- 👤 User authentication and profile management (Better Auth)
- 📋 Order history and real-time order tracking
- 🎯 **AI-Powered Shopping Concierge** (SambaNova Gemma 4 & Groq Llama)
  - Natural language product search and recommendations
  - Add-to-cart via chat interface
  - Place Cash on Delivery (COD) orders through conversation
  - Order tracking and customer support automation
- 🌐 **World-Class SEO Implementation**
  - JSON-LD structured data (Product, Organization, Breadcrumb, ItemList, Website schemas)
  - Dynamic metadata generation (title, description, Open Graph, Twitter Cards)
  - Auto-generated XML sitemap with pagination support (1000+ products)
  - Robots.txt with intelligent crawl directives
  - Google Tag Manager integration with comprehensive dataLayer
  - GA4 e-commerce event tracking (view_item, add_to_cart, purchase, etc.)
  - Google Consent Mode v2 for GDPR compliance
- 📱 Fully responsive design with mobile-first approach
- 📊 Analytics integration (Vercel Analytics, Speed Insights, GTM)
- 🔒 Cookie consent management with granular preferences
- 🎁 First-order discount automatic application system
- 🛡️ Secure HTML content rendering with DOMPurify sanitization
- ⚡ Performance optimized with Redis caching and CDN image delivery

### Backend API
- 🔐 Dual authentication: JWT (admin) + Better Auth (users)
- 📚 RESTful API with Swagger/OpenAPI documentation
- ⚡ Rate limiting and security headers (Helmet, CORS, Throttler)
- 📧 Email notifications (Brevo) - order confirmations, admin alerts
- 🖼️ Image upload and management (ImageKit + AWS S3 support)
- 💾 Redis caching with type-safe connection and fallback strategy
- 🔄 BullMQ job queues for async tasks (emails, cache invalidation)
- 📅 Scheduled tasks with @nestjs/schedule
- 🏥 Health checks and comprehensive monitoring
- 📝 Structured logging with Winston
- ✅ Input validation with class-validator and class-transformer
- 🍪 Cookie-based session management
- 📦 Multi-part file upload with on-save upload strategy
- 🗂️ Static file serving and compression (@fastify/compress)
- 🤖 AI chat API with function calling and tool execution
- 📊 Performance load testing infrastructure

## 🏗️ Architecture

```
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│   Admin Panel   │      │  User Storefront│      │   Backend API   │
│   (Next.js 16)  │      │   (Next.js 16)  │      │  (NestJS 11)    │
│   Port: 3000    │      │   Port: 3001    │      │   Port: 8000    │
└────────┬────────┘      └────────┬────────┘      └────────┬────────┘
         │                        │                        │
         │                        │                        │
         └────────────────────────┼────────────────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │                           │
              ┌─────┴─────┐             ┌──────┴──────┐
              │ PostgreSQL│             │    Redis    │
              │  (Neon)   │             │  (Upstash)  │
              └───────────┘             └─────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │                           │
              ┌─────┴─────┐             ┌──────┴──────┐
              │   AI APIs │             │  Image CDN  │
              │ SambaNova │             │  ImageKit   │
              │   Groq    │             │   AWS S3    │
              └───────────┘             └─────────────┘
```

## 🛠️ Tech Stack

### Frontend (Admin & User)
- **Framework**: Next.js 16.2 (App Router)
- **Language**: TypeScript 5
- **UI Library**: React 19.2
- **Styling**: Tailwind CSS 4
- **Components**: shadcn/ui 4.3 + Radix UI 1.4
- **Validation**: Zod 4.3
- **Icons**: Lucide React 1.8, HugeIcons 4.1
- **Barcodes**: JsBarcode 3.12
- **Alerts**: SweetAlert2 11.26
- **Rich Text**: React Quill New 3.8
- **Security**: DOMPurify 3.4 (user storefront)
- **Analytics**: Vercel Analytics 2.0 & Speed Insights 2.0
- **Monitoring**: Sentry 10.53 (user storefront)
- **Fonts**: Cormorant Garamond + Inter (Google Fonts)
- **Auth**: Better Auth 1.6

### Backend
- **Framework**: NestJS 11
- **HTTP Server**: Fastify 5.8
- **Database**: PostgreSQL (Neon)
- **ORM**: Prisma 7.8
- **Cache/Queue**: Redis (ioredis 5.10), BullMQ 5.76
- **Authentication**: JWT (@nestjs/jwt 11), Better Auth 1.6, Passport 0.7
- **Validation**: class-validator 0.15, class-transformer 0.5
- **Storage**: ImageKit 6.0, AWS S3 SDK 3.10
- **Email**: Brevo (@getbrevo/brevo 5.0)
- **Documentation**: Swagger (@nestjs/swagger 11.4)
- **Security**: Helmet, CORS, Throttler (@nestjs/throttler 6.5)
- **Logging**: Winston 3.19
- **Scheduling**: @nestjs/schedule 6.1
- **File Upload**: @fastify/multipart 10.0
- **Compression**: @fastify/compress 8.3
- **AI Integration**: SambaNova API (Gemma 4 31B), Groq API (Llama 3.3 70B)
- **Database Adapter**: @prisma/adapter-pg 7.8 (PostgreSQL native)

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** >= 20.x ([Download](https://nodejs.org/))
- **npm** >= 10.x or **yarn** >= 1.22.x
- **PostgreSQL** >= 14.x (or use [Neon](https://neon.tech/) for cloud)
- **Redis** >= 6.x (or use [Upstash](https://upstash.com/) for cloud)
- **Git** >= 2.x

**Recommended:**
- VS Code with extensions: ESLint, Prettier, Prisma, Tailwind CSS IntelliSense
- Postman or Insomnia for API testing
- Docker (optional, for containerized development)

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd orouwan
```

### 2. Install Dependencies

#### Install Backend Dependencies

```bash
cd server
npm install
```

#### Install Admin Panel Dependencies

```bash
cd ../admin
npm install
```

#### Install User Storefront Dependencies

```bash
cd ../user
npm install
```

### 3. Environment Configuration

Create `.env` files for each application based on the examples below:

#### Backend (`server/.env`)

```env
# Database Configuration
DATABASE_URL="postgresql://user:password@localhost:5432/orouwan?schema=public"

# Redis Configuration
REDIS_URL="redis://localhost:6379"

# Server Configuration
PORT=8000
HOST=0.0.0.0
BASE_URL="http://localhost:8000"
UPLOAD_DIR="./uploads"
NODE_ENV=development

# CORS Configuration (comma-separated origins)
CORS_ORIGIN=http://localhost:3000,http://localhost:3001

# JWT Configuration
# Generate secure secrets: openssl rand -base64 64
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=24h
JWT_REFRESH_SECRET=your_jwt_refresh_secret_here
JWT_REFRESH_EXPIRES_IN=7d

# ImageKit Configuration (REQUIRED)
# Get credentials from: https://imagekit.io/dashboard/developer/api-keys
IMAGEKIT_PUBLIC_KEY=your_public_key
IMAGEKIT_PRIVATE_KEY=your_private_key
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your_imagekit_id

# Email Configuration (Brevo)
# Get API key from: https://app.brevo.com/settings/account/api
BREVO_API_KEY=your_brevo_api_key
BREVO_SENDER_EMAIL=noreply@yourdomain.com
BREVO_SENDER_NAME=Orouwan
BREVO_ORDER_EMAIL=noreply@yourdomain.com
BREVO_SUPPORT_EMAIL=support@yourdomain.com

# Admin Email Notifications (comma-separated)
ADMIN_EMAILS=admin@yourdomain.com

# Application URLs
FRONTEND_URL=http://localhost:3001
ADMIN_URL=http://localhost:3000

# Next.js Revalidation Configuration
NEXT_APP_URL=http://localhost:3001
REVALIDATION_SECRET=your_revalidation_secret_here
```

#### Admin Panel (`admin/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_APP_NAME="Orouwan Admin"
NEXT_PUBLIC_API_TIMEOUT=10000
NEXT_PUBLIC_MAX_FILE_SIZE=5242880
NEXT_PUBLIC_DEFAULT_PAGE_SIZE=10
```

#### User Storefront (`user/.env.local`)

```env
# Next.js App Configuration
NEXT_PUBLIC_API_URL=http://localhost:8000

# SEO & Site Configuration
NEXT_PUBLIC_SITE_URL=http://localhost:3001
NEXT_PUBLIC_APP_NAME=Orouwan
NEXT_PUBLIC_APP_DESCRIPTION=Premium bedsheets & home decor brand in Bangladesh

# Revalidation Secret (must match server/.env)
REVALIDATION_SECRET=your_revalidation_secret_here
```

### 4. Database Setup

#### Option A: Using Local PostgreSQL

1. Create a PostgreSQL database:

```bash
psql -U postgres
CREATE DATABASE orouwan;
\q
```

2. Update `server/.env` with your database URL:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/orouwan?schema=public"
```

3. Run Prisma migrations:

```bash
cd server
npx prisma migrate dev
```

4. Generate Prisma Client:

```bash
npx prisma generate
```

5. (Optional) Seed the database with initial data:

```bash
npm run seed
```

#### Option B: Using Neon (Cloud PostgreSQL)

1. Create a free account at [Neon](https://neon.tech/)
2. Create a new project and database
3. Copy the connection string from Neon dashboard
4. Update `server/.env` with the Neon connection string:

```env
DATABASE_URL="postgresql://user:password@ep-xxx.xxx.aws.neon.tech/neondb?sslmode=require"
```

5. Run migrations:

```bash
cd server
npx prisma migrate dev
npx prisma generate
```

### 5. Redis Setup

#### Option A: Using Local Redis

1. Install Redis:

```bash
# macOS
brew install redis

# Ubuntu/Debian
sudo apt-get install redis-server
```

2. Start Redis server:

```bash
redis-server
```

3. Update `server/.env`:

```env
REDIS_URL="redis://localhost:6379"
```

#### Option B: Using Upstash (Cloud Redis)

1. Create a free account at [Upstash](https://upstash.com/)
2. Create a new Redis database
3. Copy the connection string
4. Update `server/.env`:

```env
REDIS_URL="rediss://default:password@xxx.upstash.io:6379"
```

## 🏃 Running the Application

You need to run all three applications simultaneously. Open **three separate terminal windows**:

### Terminal 1: Backend Server

```bash
cd server
npm run start:dev
```

The API will be available at: `http://localhost:8000`
API Documentation (Swagger): `http://localhost:8000/api/docs`

### Terminal 2: Admin Panel

```bash
cd admin
npm run dev
```

The admin panel will be available at: `http://localhost:3000`

### Terminal 3: User Storefront

```bash
cd user
npm run dev
```

The storefront will be available at: `http://localhost:3001`

### Quick Start Script (Optional)

Create a `start.sh` script in the root directory:

```bash
#!/bin/bash

# Start Backend
echo "Starting Backend Server..."
cd server && npm run start:dev &

# Start Admin Panel
echo "Starting Admin Panel..."
cd ../admin && npm run dev &

# Start User Storefront
echo "Starting User Storefront..."
cd ../user && npm run dev &

# Wait for all processes
wait
```

Make it executable and run:

```bash
chmod +x start.sh
./start.sh
```

## 🔐 Default Credentials

### Admin Panel

After seeding the database, use these credentials:

- **Email**: `admin@wr.com`
- **Password**: `admin123`

**⚠️ IMPORTANT**: Change the default password immediately in production!

## 📁 Project Structure

```
orouwan/
├── admin/                      # Admin Dashboard (Next.js)
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── app/                # Next.js App Router
│   │   │   ├── (admin)/        # Protected admin routes
│   │   │   │   ├── dashboard/  # Dashboard page
│   │   │   │   ├── products/   # Product management
│   │   │   │   ├── orders/     # Order management
│   │   │   │   ├── employees/  # Employee management
│   │   │   │   ├── categories/ # Category management
│   │   │   │   └── ...         # Other admin features
│   │   │   ├── login/          # Login page
│   │   │   ├── layout.tsx      # Root layout
│   │   │   └── page.tsx        # Root redirect
│   │   ├── components/         # React components
│   │   │   ├── common/         # Reusable components
│   │   │   ├── layout/         # Layout components
│   │   │   ├── ui/             # shadcn/ui components
│   │   │   └── products/       # Product-specific components
│   │   ├── context/            # React contexts (Auth, Theme)
│   │   ├── hooks/              # Custom React hooks
│   │   ├── lib/                # Utilities and config
│   │   ├── services/           # API service layer
│   │   └── types/              # TypeScript definitions
│   ├── .env.local              # Environment variables
│   └── package.json
│
├── server/                     # Backend API (NestJS)
│   ├── prisma/                 # Database schema & migrations
│   │   ├── schema.prisma       # Prisma schema
│   │   └── migrations/         # Migration files
│   ├── generated/              # Auto-generated Prisma client
│   ├── src/
│   │   ├── modules/            # Feature modules
│   │   │   ├── auth/           # JWT authentication
│   │   │   ├── better-auth/    # Better Auth integration
│   │   │   ├── employees/      # Employee management
│   │   │   ├── departments/    # Department management
│   │   │   ├── designations/   # Designation management
│   │   │   ├── products/       # Product & variant management
│   │   │   ├── categories/     # Category & subcategory management
│   │   │   ├── attributes/     # Product attributes
│   │   │   ├── stock/          # Inventory & stock movements
│   │   │   ├── orders/         # Order management
│   │   │   ├── cart/           # Shopping cart
│   │   │   ├── banners/        # Banner management
│   │   │   ├── popup/          # Promotional popup
│   │   │   ├── discounts/      # Discount system
│   │   │   ├── first-order-coupon/  # First-order enforcement
│   │   │   ├── shipping-settings/ # Multi-zone shipping
│   │   │   ├── contact-messages/  # Contact form submissions
│   │   │   ├── homepage/       # Homepage content
│   │   │   ├── trash/          # Soft delete recovery
│   │   │   ├── email/          # Email service (Brevo)
│   │   │   ├── redis/          # Redis caching
│   │   │   ├── storage/        # File storage (ImageKit/S3)
│   │   │   └── health/         # Health checks
│   │   ├── common/             # Shared utilities & guards
│   │   ├── config/             # Configuration files
│   │   ├── lib/                # Libraries (auth, etc.)
│   │   ├── types/              # TypeScript type definitions
│   │   ├── app.module.ts       # Root module
│   │   └── main.ts             # Application entry point
│   ├── seed.js                 # Database seeding script
│   ├── seed-employees.js       # Employee seeding
│   ├── seed-banner.js          # Banner seeding
│   ├── load-tests/             # Performance load tests
│   ├── .env                    # Environment variables
│   └── package.json
│
├── user/                       # User Storefront (Next.js)
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── app/                # Next.js App Router
│   │   │   ├── products/       # Product pages
│   │   │   ├── collections/    # Collection pages
│   │   │   ├── checkout/       # Checkout flow
│   │   │   ├── orders/         # Order history
│   │   │   ├── profile/        # User profile
│   │   │   ├── login/          # Login page
│   │   │   ├── register/       # Registration page
│   │   │   ├── layout.tsx      # Root layout
│   │   │   └── page.tsx        # Homepage
│   │   ├── components/         # React components
│   │   ├── services/           # API services
│   │   ├── lib/                # Utilities (cart, SEO, etc.)
│   │   └── types/              # TypeScript definitions
│   ├── .env.local              # Environment variables
│   └── package.json
│
├── README.md                   # This file
└── .gitignore
```

## 📚 API Documentation

Once the backend server is running, access the Swagger API documentation at:

```
http://localhost:8000/api/docs
```

The API documentation includes:
- All available endpoints with request/response schemas
- Authentication requirements (JWT/Better Auth)
- Try-it-out functionality for testing
- Model definitions and data structures

### Key API Endpoints

#### Authentication
- **JWT Auth**: `/api/auth/*` (login, refresh, logout)
- **Better Auth**: `/api/better-auth/*` (user auth session)

#### Product Management
- **Products**: `/api/products` (CRUD, variants, search, filtering)
- **Categories**: `/api/categories` (with subcategories, shipping details)
- **Attributes**: `/api/attributes` (product attributes)
- **Size Charts**: `/api/size-charts` (per category)
- **Colors**: `/api/colors` (color management)
- **Fabrics**: `/api/fabrics` (fabric materials)

#### Inventory & Orders
- **Stock**: `/api/stock` (movements, inventory tracking)
- **Orders**: `/api/orders` (creation, status updates, tracking)
- **Cart**: `/api/cart` (session-based cart operations)

#### Marketing & Content
- **Banners**: `/api/banners` (homepage & collection banners)
- **Popups**: `/api/popups` (promotional popups)
- **Discounts**: `/api/discounts` (coupon codes, promotions)
- **First-Order Coupon**: `/api/first-order-coupon` (enforcement)
- **Homepage**: `/api/homepage` (homepage content)

#### Administration
- **Employees**: `/api/employees` (staff management)
- **Departments**: `/api/departments`
- **Designations**: `/api/designations`
- **Shipping Settings**: `/api/shipping-settings` (multi-zone)
- **Contact Messages**: `/api/contact-messages`
- **Trash**: `/api/trash` (soft delete recovery)

#### System
- **Health**: `/api/health` (health checks)
- **Storage**: `/api/storage` (file uploads)

## 📝 Development Guidelines

### Code Style

- **TypeScript**: Strict mode enabled across all projects
- **ESLint**: Code quality enforcement
- **Prettier**: Automatic code formatting
- **Naming Conventions**:
  - Files: kebab-case (`product-list.tsx`)
  - Components: PascalCase (`ProductList.tsx`)
  - Functions/Variables: camelCase (`getProducts()`)
  - Constants: UPPER_SNAKE_CASE (`MAX_FILE_SIZE`)

### Git Workflow

1. Create feature branches from `develop`:

```bash
git checkout -b feature/your-feature-name
```

2. Commit messages (Conventional Commits):

```bash
feat: add product filtering
fix: resolve cart total calculation
docs: update API documentation
refactor: optimize database queries
```

3. Push and create pull requests to `develop`

### Adding New Features

#### Backend (NestJS)

1. Generate a new module:

```bash
cd server
npx nest generate module modules/your-feature
```

2. Create DTOs in `dto/` folder
3. Add validation decorators
4. Implement service logic
5. Create controller with routes
6. Update Prisma schema if needed
7. Run migration: `npx prisma migrate dev`

#### Frontend (Next.js)

1. Create types in `src/types/`
2. Add validation schema (Zod) in admin
3. Create service in `src/services/`
4. Build components in `src/components/`
5. Create page in `src/app/`
6. Test thoroughly

### Database Changes

1. Update `server/prisma/schema.prisma`
2. Create migration:

```bash
cd server
npx prisma migrate dev --name description_of_change
```

3. Generate client (auto-generates to `server/generated/prisma`):

```bash
npx prisma generate
```

4. Test migrations in development before production

### Testing

#### Backend Tests

```bash
cd server

# Run unit tests
npm test

# Run tests in watch mode
npm run test:watch

# Run test coverage
npm run test:cov

# Run e2e tests
npm run test:e2e
```

#### Load Testing

The project includes load tests in `server/load-tests/`:

```bash
cd server/load-tests

# Run smoke test
node smoke-test.js

# Run stress test
node stress-test.js

# Run category API load test
node category-api-load-test.js
```

### Code Formatting

```bash
# Format backend code
cd server
npm run format

# Lint all projects
npm run lint
```

## 🚀 Deployment

### Backend (NestJS)

#### Option 1: VPS/Dedicated Server

1. Build the application:

```bash
cd server
npm run build
```

2. Set production environment variables
3. Run migrations:

```bash
npx prisma migrate deploy
```

4. Start the server:

```bash
npm run start:prod
```

5. Use PM2 for process management:

```bash
npm install -g pm2
pm2 start dist/src/main.js --name orouwan-api
pm2 save
pm2 startup
```

#### Option 2: Docker

```bash
docker build -t orouwan-api ./server
docker run -p 8000:8000 --env-file ./server/.env orouwan-api
```

### Frontend (Next.js)

#### Vercel (Recommended)

1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

Or manually:

```bash
# Admin
cd admin
vercel deploy --prod

# User
cd user
vercel deploy --prod
```

#### Manual Build

```bash
npm run build
npm start
```

### Database (Production)

- **PostgreSQL**: Use managed services like Neon, Supabase, or AWS RDS
- **Redis**: Use Upstash, AWS ElastiCache, or Redis Cloud
- **Backups**: Enable automated backups
- **Migrations**: Run `npx prisma migrate deploy` (not `dev`)

### Environment Variables (Production)

**Critical changes for production:**

1. Generate secure secrets:

```bash
openssl rand -base64 64  # For JWT secrets
openssl rand -base64 32  # For revalidation secret
```

2. Update CORS origins to production URLs
3. Set `NODE_ENV=production`
4. Use production database URLs
5. Configure proper email sender addresses

## 🔧 Troubleshooting

### Common Issues

#### 1. Database Connection Errors

```
Error: Can't reach database server
```

**Solution:**
- Verify `DATABASE_URL` in `server/.env`
- Check if PostgreSQL/Neon is running
- Test connection: `psql <DATABASE_URL>`
- For Neon: Ensure `PRISMA_DISABLE_ADVISING_LOCK=true` is set if experiencing migration locks

#### 2. Redis Connection Errors

```
Error: connect ECONNREFUSED 127.0.0.1:6379
```

**Solution:**
- Start Redis server: `redis-server`
- Or update `REDIS_URL` to use Upstash
- The system uses a type-safe fallback strategy for Redis connections

#### 3. Port Already in Use

```
Error: listen EADDRINUSE: address already in use :::8000
```

**Solution:**
```bash
# Find process using the port
lsof -ti:8000 | xargs kill -9

# Or use a different port in .env
PORT=8001
```

#### 4. Prisma Client Not Generated

```
Error: @prisma/client did not initialize yet
```

**Solution:**
```bash
cd server
npx prisma generate
```

**Note:** The Prisma client is generated to `server/generated/prisma` (not node_modules)

#### 5. CORS Errors

```
Access to fetch has been blocked by CORS policy
```

**Solution:**
- Update `CORS_ORIGIN` in `server/.env` to include your frontend URLs
- Ensure URLs match exactly (including protocol and port)
- Format: `CORS_ORIGIN=http://localhost:3000,http://localhost:3001`

#### 6. Image Upload Failures

```
Error: ImageKit authentication failed
```

**Solution:**
- Verify ImageKit credentials in `server/.env`
- Check ImageKit dashboard for active status
- Ensure folder permissions are correct
- Files are uploaded on form save, not on selection

#### 7. Email Not Sending

```
Error: Brevo API key invalid
```

**Solution:**
- Verify `BREVO_API_KEY` in `server/.env`
- Check Brevo dashboard for sender verification
- Ensure sender email is verified in Brevo
- Check admin email notifications in `ADMIN_EMAILS`

#### 8. Migration Drift Issues

```
Error: Migration drift detected
```

**Solution:**
```bash
# Never use db push in production
cd server

# Create migration file
npx prisma migrate dev --create-only

# Deploy migration
npx prisma migrate deploy
```

**Important:** Always use migrations, never `prisma db push` in production

#### 9. BullMQ Queue Issues

```
Error: Redis connection failed for BullMQ
```

**Solution:**
- Ensure Redis is running and accessible
- Check `REDIS_URL` configuration
- BullMQ uses a connection fallback strategy with type-safe configuration

### Debug Mode

Run backend in debug mode:

```bash
cd server
npm run start:debug
```

Attach debugger from VS Code or Chrome DevTools.

### Logs

Check application logs:

```bash
# Backend logs (if using PM2)
pm2 logs orouwan-api

# Frontend logs
# Check browser console and terminal output
```

### Performance Monitoring

- **Load Tests**: Located in `server/load-tests/`
- **Health Checks**: Available at `/api/health`
- **Redis Caching**: Monitor cache hit rates
- **Database Queries**: Check Prisma query logs in development

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Commit Message Format

We follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` - New features
- `fix:` - Bug fixes
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, semicolons, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks, dependencies

## 📄 License

Private - Orouwan

All rights reserved. This is proprietary software and cannot be copied, modified, or distributed without explicit permission.

## 📞 Support

For issues, questions, or support:

- **Email**: support@orouwan.com
- **Documentation**: [API Docs](http://localhost:8000/api/docs) (when server is running)

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- Powered by [NestJS](https://nestjs.com/)
- Database by [Prisma](https://www.prisma.io/)
- UI Components by [shadcn/ui](https://ui.shadcn.com/)
- Hosting by [Vercel](https://vercel.com/)

## 📌 Key Architecture Notes

### Brand & Business Focus
**Orouwan** is a premium bedsheets and home decor e-commerce brand based in Bangladesh, specializing in:
- Luxury bedsheets (King, Queen sizes)
- Home decor accessories
- Premium textile products
- Cash on Delivery (COD) nationwide shipping
- Multi-zone shipping rates (Dhaka, Sub-Dhaka, Outside Dhaka)

### File Upload Strategy
**Important:** Files are uploaded on form **save**, NOT on file selection.
- User selects files → Local previews shown immediately
- User can add/remove/reorder freely (no server impact)
- Form submit → Upload to cloud storage (ImageKit/S3)
- If upload fails → Form not saved, error shown
- If user closes browser → No files uploaded, no waste

### Authentication System
The platform uses a **dual authentication** approach:
- **JWT Auth**: For admin panel API access with HTTP-only cookies
- **Better Auth**: For user storefront session management with cookie-based sessions

### AI-Powered Shopping Concierge
The user storefront features an **AI chat assistant** that:
- Uses SambaNova Gemma 4 31B as primary AI model with Groq Llama 3.3 70B as fallback
- Supports natural language product search and recommendations
- Can add products to cart via chat interface
- Places Cash on Delivery (COD) orders through conversation
- Provides order tracking and customer support
- Displays product recommendations with images and pricing
- Includes feedback rating system (thumbs up/down)
- Implements rate limiting (15 requests/minute per IP)
- Tracks chat interactions via GA4/GTM dataLayer

### SEO & Analytics Infrastructure
**World-class SEO implementation** includes:
- **JSON-LD Structured Data**: Product, Organization, Breadcrumb, ItemList, Website schemas
- **Dynamic Metadata**: Auto-generated titles, descriptions, Open Graph, Twitter Cards
- **XML Sitemap**: Dynamic generation with pagination support (1000+ products), categories, and static pages
- **Robots.txt**: Intelligent crawl directives blocking admin/auth paths
- **Google Tag Manager**: GTM-TPZ8HQ6 with comprehensive dataLayer
- **GA4 E-commerce Tracking**: view_item, view_item_list, add_to_cart, remove_from_cart, begin_checkout, purchase, search, chat_interaction
- **Google Consent Mode v2**: GDPR-compliant cookie consent with granular preferences
- **Cookie Consent Banner**: Accept/Reject/Customize with category-level controls
- **Rich Results Ready**: Product prices, availability, ratings visible in Google search

### Database Strategy
- **Migrations Only**: Never use `prisma db push` in production
- **Safe Updates**: Use `--create-only` flag then `migrate deploy`
- **Neon Compatible**: `PRISMA_DISABLE_ADVISING_LOCK=true` for cloud PostgreSQL
- **Soft Deletes**: All major entities support soft delete with recovery
- **Generated Client**: Prisma client generates to `server/generated/prisma` (not node_modules)

### Caching & Performance
- **Redis Caching**: Type-safe connection with fallback strategy
  - Product search index caching (O(1) instant search)
  - Category and product detail caching
  - Cache invalidation via BullMQ queues
- **BullMQ Queues**: For async jobs (emails, cache invalidation, scheduled tasks)
- **Load Tested**: Includes comprehensive load tests in `server/load-tests/`
- **CDN Images**: ImageKit integration with automatic optimization
- **Font Optimization**: Next.js Font with preconnect and dns-prefetch

### Security Features
- **Helmet**: Security headers
- **Rate Limiting**: Throttler protection (API + chat rate limiting)
- **CORS**: Configured origins for admin and user storefront
- **Input Validation**: class-validator + Zod schemas
- **HTML Sanitization**: DOMPurify for user-generated content and rich text
- **Secure Secrets**: JWT, revalidation secrets via environment variables
- **Cookie Security**: HTTP-only, secure, sameSite cookies
- **Consent Management**: GDPR-compliant with granular user control

### Discount & Promotion System
Advanced discount engine supporting:
- **Percentage discounts**: Fixed percentage off
- **Fixed amount discounts**: Specific amount off
- **First-order discounts**: Auto-applied for new customers
- **BOGO (Buy One Get One)**: Promotional offers
- **Tiered discounts**: Buy X, save Y% (progressive savings)
- **Cart total thresholds**: Discounts based on cart value
- **Automatic enforcement**: First-order coupons automatically applied
- **Schema-compliant**: SEO-friendly with sale pricing in JSON-LD

### Multi-Zone Shipping
Dynamic shipping calculation based on location:
- **Inside Dhaka**: 80 BDT (1-2 days delivery)
- **Sub Dhaka** (Gazipur, Narayanganj, etc.): 100 BDT (2-3 days)
- **Outside Dhaka**: 130 BDT (3-5 days)
- **Free shipping threshold**: Configurable minimum order value
- **Real-time calculation**: Updated during checkout flow
- **Schema markup**: Shipping details included in Product JSON-LD

---

**Made with ❤️ by Orouwan Team**

*Premium Bedsheets & Home Decor Brand - Made in Bangladesh*

**Website**: https://orouwan.com  
**Support**: support@orouwan.com  
**API Documentation**: http://localhost:8000/api/docs (when server is running)
