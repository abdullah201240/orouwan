# Orouwan Admin Panel

Enterprise-grade admin dashboard built with Next.js 16, React 19, and TypeScript.

## 🚀 Features

### Core Architecture
- **Type Safety**: Full TypeScript coverage with strict mode
- **Component-Based**: Modular, reusable component architecture
- **Service Layer**: Clean separation of concerns with API services
- **Custom Hooks**: Reusable state management hooks
- **Error Handling**: Global error boundaries for graceful degradation

### Security & Authentication
- **JWT Authentication**: Token-based auth with expiry management
- **Secure Cookies**: HTTP-only cookies for session management
- **Input Validation**: Zod schema validation for all forms
- **CSRF Protection**: Built-in CSRF token support
- **Role-Based Access**: RBAC support for permissions

### Performance
- **Optimized Rendering**: useMemo/useCallback for performance
- **Lazy Loading**: Code splitting and dynamic imports
- **Image Optimization**: Next.js Image component
- **Debounced Search**: Efficient search with debouncing
- **Pagination**: Client and server-side pagination support

### Developer Experience
- **TypeScript**: Strict type checking
- **ESLint**: Code quality enforcement
- **Hot Reload**: Fast development with Next.js
- **Environment Config**: Centralized configuration management
- **Validation Schemas**: Reusable Zod schemas

## 📁 Project Structure

```
admin/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (admin)/           # Admin routes (authenticated)
│   │   ├── login/             # Login page
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Root redirect
│   ├── components/
│   │   ├── common/            # Reusable components
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── StatusBadge.tsx
│   │   │   ├── PageHeader.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   └── DataTable/
│   │   ├── layout/            # Layout components
│   │   │   ├── Header.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── Footer.tsx
│   │   ├── products/          # Product-specific components
│   │   └── ui/                # shadcn/ui components
│   ├── context/               # React contexts
│   │   └── ThemeContext.tsx
│   ├── hooks/                 # Custom React hooks
│   │   ├── useDebounce.ts
│   │   ├── useFilters.ts
│   │   ├── usePagination.ts
│   │   └── useSorting.ts
│   ├── lib/                   # Utilities and config
│   │   ├── config.ts          # Environment config
│   │   ├── constants.ts       # Business constants
│   │   ├── validation-schemas.ts  # Zod schemas
│   │   ├── sku-generator.ts
│   │   ├── barcode-system.ts
│   │   └── utils.ts
│   ├── services/              # API services
│   │   ├── api.ts             # Base API client
│   │   ├── auth.service.ts    # Authentication
│   │   ├── products.service.ts
│   │   ├── orders.service.ts
│   │   └── customers.service.ts
│   ├── types/                 # TypeScript definitions
│   │   ├── common.types.ts
│   │   ├── product.types.ts
│   │   ├── order.types.ts
│   │   └── customer.types.ts
│   └── middleware.ts          # Next.js middleware
├── public/                    # Static assets
├── .env.example              # Environment variables template
└── package.json
```

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript 5
- **UI Library**: React 19
- **Styling**: Tailwind CSS 4
- **Components**: shadcn/ui + Radix UI
- **Validation**: Zod
- **Icons**: Lucide React
- **Barcodes**: JsBarcode
- **Alerts**: SweetAlert2

## 🚦 Getting Started

### Prerequisites
- Node.js 20+ 
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd cloth/admin
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env.local
```

Edit `.env.local` with your configuration:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_APP_NAME="Orouwan Admin"
```

4. **Run development server**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the admin panel.

### Default Login Credentials
- **Email**: admin@wr.com
- **Password**: admin123

## 📝 Development

### Code Style
- ESLint for code quality
- Prettier for formatting (auto-configured)
- TypeScript strict mode enabled

### Adding New Features

1. **Create types** in `src/types/`
2. **Add validation schema** in `src/lib/validation-schemas.ts`
3. **Create service** in `src/services/`
4. **Build components** in `src/components/`
5. **Create page** in `src/app/(admin)/`

### Custom Hooks Usage

```typescript
// Pagination
const { currentPage, goToPage, getPageNumbers } = usePagination({
  totalItems: 100,
  itemsPerPage: 10,
});

// Filtering
const { filters, setFilter } = useFilters<ProductFilter>({
  initialFilters: { status: 'all', category: 'all' },
});

// Sorting
const { sortBy, sortOrder, handleSort } = useSorting<Product>();

// Debounce
const debouncedSearch = useDebounce(searchTerm, 300);
```

### Service Layer Pattern

```typescript
// services/products.service.ts
export const productsService = {
  async getAll(filters?: ProductFilter): Promise<Product[]> {
    const response = await apiClient.get<Product[]>('/products');
    return response.data;
  },
  
  async create(data: ProductFormData): Promise<Product> {
    const response = await apiClient.post<Product>('/products', data);
    return response.data;
  },
};
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage
```

## 🏗️ Build for Production

```bash
npm run build
npm start
```

## 🔐 Security Features

- JWT token authentication with expiry
- HTTP-only cookies for session management
- Zod validation for all user inputs
- CSRF protection ready
- XSS protection via React
- Rate limiting ready (server-side)

## 📊 Performance Optimizations

- **Code Splitting**: Automatic with Next.js
- **Image Optimization**: Next.js Image component
- **Font Optimization**: Next.js Font
- **Bundle Analysis**: Ready for @next/bundle-analyzer
- **Caching**: React Query ready (planned)

## 🌐 API Integration

The admin panel is designed to work with a RESTful API. Update the base URL in `.env.local`:

```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api
```

All API calls include:
- Automatic JWT token injection
- Request timeout (configurable)
- Retry logic with exponential backoff
- Error handling and logging

## 📚 Key Libraries

### Validation
```typescript
import { productSchema } from '@/lib/validation-schemas';

const result = productSchema.safeParse(formData);
if (!result.success) {
  // Handle validation errors
}
```

### Authentication
```typescript
import { authService } from '@/services/auth.service';

// Login
await authService.login({ email, password });

// Check auth
if (authService.isAuthenticated()) {
  // User is logged in
}

// Logout
authService.logout();
```

### API Client
```typescript
import { apiClient } from '@/services/api';

// GET request
const response = await apiClient.get<Product[]>('/products');

// POST request
const response = await apiClient.post<Product>('/products', data);
```

## 🎨 UI Components

Built with shadcn/ui - fully customizable and accessible components.

### Common Components
- `StatusBadge`: Status display with color coding
- `PageHeader`: Consistent page headers
- `EmptyState`: No data states
- `DataTablePagination`: Advanced pagination
- `ErrorBoundary`: Error recovery

## 🚀 Deployment

### Vercel (Recommended)
```bash
vercel deploy
```

### Docker
```bash
docker build -t wr-admin .
docker run -p 3000:3000 wr-admin
```

### Manual
```bash
npm run build
# Deploy .next folder and public assets
```

## 📖 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API URL | http://localhost:3001/api |
| `NEXT_PUBLIC_API_TIMEOUT` | Request timeout (ms) | 10000 |
| `NEXT_PUBLIC_APP_NAME` | Application name | Orouwan Admin |
| `NEXT_PUBLIC_MAX_FILE_SIZE` | Max upload size (bytes) | 5242880 |
| `NEXT_PUBLIC_DEFAULT_PAGE_SIZE` | Default pagination size | 10 |

## 🤝 Contributing

1. Follow TypeScript strict mode
2. Add types for all new code
3. Use Zod validation for forms
4. Write meaningful commit messages
5. Test before submitting PR

## 📄 License

Private - Orouwan

## 🆘 Support

For issues and questions, contact the development team.

---

**Built with ❤️ using Next.js and TypeScript**
