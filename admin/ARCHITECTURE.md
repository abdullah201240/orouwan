# Admin Panel Architecture Documentation

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                   Admin Panel (Next.js 16)               │
├─────────────────────────────────────────────────────────┤
│  Presentation Layer                                      │
│  ├─ Pages (App Router - protected pages group)           │
│  ├─ Components (UI, Common, Layout, Products, Orders)    │
│  └─ Layouts (Root, Admin)                               │
├─────────────────────────────────────────────────────────┤
│  Business Logic Layer                                    │
│  ├─ API Services (HTTP request wrapper with retries)     │
│  ├─ Custom Hooks (Pagination, Filters, Sorting, Debounce)│
│  ├─ Validation Schemas (Zod validation for forms)        │
│  └─ Dynamic SKU & Barcode Systems                        │
├─────────────────────────────────────────────────────────┤
│  Data Access Layer                                       │
│  ├─ API Services Layer (Banners, Categories, Products,   │
│  │  Stock, Discounts, Employees, size-charts, etc.)      │
│  ├─ Local Storage (Cached user profile state)            │
│  └─ Secure HTTP-Only Cookies (Managed sessions)          │
├─────────────────────────────────────────────────────────┤
│  Infrastructure Layer                                    │
│  ├─ Configuration (Type-safe Environment variables)      │
│  ├─ Utilities (Helpers, Formatters, Label Printer)       │
│  └─ Constants (Status types, Payment options, Couriers)  │
└─────────────────────────────────────────────────────────┘
```

## Directory Structure

```
admin/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── (admin)/                  # Admin routes (client-side protected group)
│   │   │   ├── attributes/           # Product attributes management
│   │   │   │   ├── colors/           # Color options CRUD
│   │   │   │   ├── fabrics/          # Fabrics parameters CRUD
│   │   │   │   └── size-charts/      # Category-specific size guides
│   │   │   ├── banners/              # Homepage & promo banner CRUD
│   │   │   ├── categories/           # Product root categories CRUD
│   │   │   ├── contact-messages/     # Customer messages listing/reply inbox
│   │   │   ├── dashboard/            # High-level KPIs & inventory valuation stats
│   │   │   ├── discounts/            # Promo codes & discount coupon CRUD
│   │   │   ├── employees/            # Team members directory & management
│   │   │   │   ├── departments/      # Organization departments setup
│   │   │   │   └── designations/     # Employee job titles/salary scale level setup
│   │   │   ├── inventory/            # Inventory operations
│   │   │   │   ├── movements/        # Historical log of stock adjustments/movements
│   │   │   │   └── scanner/          # Interactive barcode scanner utility page
│   │   │   ├── orders/               # Sales orders management & print layouts
│   │   │   ├── popup/                # Popup promo campaign management
│   │   │   ├── products/             # Main catalog management
│   │   │   │   ├── [id]/             # Product view & edit sub-routes
│   │   │   │   └── labels/           # Barcode printing utility pages (bulk / individual)
│   │   │   ├── profile/              # Employee personal profile & password updates
│   │   │   ├── reports/              # Advanced reporting dashboards
│   │   │   │   ├── inventory/        # Stock levels and asset valuations
│   │   │   │   ├── products/         # Product listing & sales performance report
│   │   │   │   └── sales/            # Sales volumes & revenue reporting
│   │   │   ├── reviews/              # Product review moderation
│   │   │   ├── shipping-settings/    # Shipping cost rules & policy configs
│   │   │   ├── stock-management/     # Physical stock adjustment (manual/scanning)
│   │   │   ├── subcategories/        # Nested product categories CRUD
│   │   │   ├── trash/                # Recovery of soft-deleted models
│   │   │   └── layout.tsx            # Protected panel layout (sidebar, header, content wrapper)
│   │   ├── login/                    # Login screen
│   │   ├── layout.tsx                # Root layout (provides Theme, Tooltip, Auth, and ErrorBoundary)
│   │   └── page.tsx                  # Root redirect (directs user depending on login status)
│   │
│   ├── components/
│   │   ├── ThemeScript.tsx           # Global script avoiding layout flashes on theme loading
│   │   ├── common/                   # Reusable components
│   │   │   ├── ConfirmDialog.tsx     # Double-check modal for actions
│   │   │   ├── DataTable/            # Paginated data table grid wrappers
│   │   │   ├── EmptyState.tsx        # UI placeholder for no items found
│   │   │   ├── ErrorBoundary.tsx     # Graceful error handler fallback
│   │   │   ├── FilterBar.tsx         # Universal input filters
│   │   │   ├── PageHeader.tsx        # Header component with title & actions
│   │   │   └── StatusBadge.tsx       # Standard badge helper for categories, order status, etc.
│   │   ├── layout/                   # Structural page elements
│   │   │   ├── Header.tsx            # Top bar with profile details & theme toggler
│   │   │   ├── Sidebar.tsx           # Collapsible primary navigation panel
│   │   │   └── Footer.tsx            # Panel footer details
│   │   ├── orders/                   # Order-specific UI
│   │   │   └── Invoice.tsx           # Printable PDF/HTML document format for billing
│   │   ├── products/                 # Tabular wizard subcomponents for editing products
│   │   │   ├── ContentTab.tsx        # Long descriptions editor (rich text)
│   │   │   ├── GeneralTab.tsx        # Core metadata, price, and category mapping
│   │   │   ├── ProductHeader.tsx     # Edit/Create contextual header
│   │   │   ├── SEOTab.tsx            # Search engine meta-tags settings
│   │   │   ├── SKUPreviewModal.tsx   # Dynamic variant code previewer
│   │   │   ├── VariantsTab.tsx       # Complex matrix setup for sizes, colors, images and stock
│   │   │   └── types.ts              # Component-level product state definitions
│   │   └── ui/                       # shadcn/ui components library
│   │       ├── avatar.tsx
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── dialog.tsx
│   │       └── ... (radix + tailwind basic elements)
│   │
│   ├── context/                      # State providers
│   │   ├── AuthContext.tsx           # Global user state, login/logout, profile updates
│   │   └── ThemeContext.tsx          # System dark/light preferences toggler
│   │
│   ├── hooks/                        # Custom reusable React hooks
│   │   ├── useDebounce.ts            # Delays updates to state to optimize filter typing
│   │   ├── useFilters.ts             # Manages pagination/filtering queries
│   │   ├── usePagination.ts          # Offsets, slice boundaries, and page items math
│   │   └── useSorting.ts             # Sorted column direction handlers
│   │
│   ├── lib/                          # Business configurations & utilities
│   │   ├── barcode-system.ts         # JSBarcode builder, formats, checks
│   │   ├── config.ts                 # Type-safe process.env configuration values
│   │   ├── constants.ts              # Reusable status lists, payment gateways, and system defaults
│   │   ├── helpers.ts                # General functions (formatCurrency, formatDate, debounce, storage)
│   │   ├── label-printer.ts          # Thermal printing formatting utilities (A4 vs Roll sizes)
│   │   ├── sku-codes.ts              # API-fetched dynamic categories and colors codes for prefixing
│   │   ├── sku-export.ts             # CSV/Excel downloading functions for catalog exports
│   │   ├── sku-generator.ts          # Variant cross-join algorithm for automatic SKU code building
│   │   ├── stock-movements.ts        # FIFO inventory log builders and valuation helpers
│   │   ├── utils.ts                  # Classnames (clsx + tailwind-merge) utility
│   │   └── validation-schemas.ts     # Zod schema definitions for form validation
│   │
│   ├── services/                     # API Communication layer
│   │   ├── api.ts                    # Axios-like fetch wrapper with timeout, backoff, and retry
│   │   ├── auth.service.ts           # Login, logout, session lists, password change
│   │   ├── banners.service.ts        # Hero & promotion banner actions
│   │   ├── categories.service.ts     # Main product categories actions
│   │   ├── colors.service.ts         # Color palette codes settings
│   │   ├── contact-messages.service.ts # Feedback queries handling
│   │   ├── discounts.service.ts      # Discount coupon list CRUD
│   │   ├── employees.service.ts      # Employees list, departments, designations CRUD
│   │   ├── fabrics.service.ts        # Fabric properties configs
│   │   ├── orders.service.ts         # Customer orders listing and status updates
│   │   ├── popup.service.ts          # Modal banner announcements config
│   │   ├── products.service.ts       # Products, variants matrix, imageKit integrations
│   │   ├── shipping-settings.service.ts # Delivery pricing tiers
│   │   ├── size-charts.service.ts    # Measurements guides definitions
│   │   ├── stock.service.ts          # Physical stock quantities adjust & movements log
│   │   └── subcategories.service.ts  # Nested child categories actions
│   │
│   └── types/                        # TypeScript type declarations
│       ├── auth.types.ts             # Authentication payloads
│       ├── common.types.ts           # Generic HTTP response, errors, and list structures
│       ├── customer.types.ts         # Customers fields definitions
│       ├── index.ts                  # Main export barrel for all types
│       ├── models.ts                 # Domain models (Employee, Category, Product, etc.)
│       └── product.types.ts          # Tab values and variant setup types

## Data Flow Architecture

### 1. User Authentication Flow

```
User Input → Zod Validation → AuthService.login()
                                    ↓
                       HTTP POST with Credentials (include)
                                    ↓
                       Server verifies & issues Session Cookie
                                    ↓
                       Save User Profile Metadata to LocalStorage
                                    ↓
                       Update AuthContext State (user, isAuthenticated)
                                    ↓
                       Redirect to Dashboard / Profile (force change password)
```

### 2. Data Fetching Flow

```
Component Mount → Service Method Call → ApiClient Request Method
                                              ↓
                                     Include Session Cookies
                                              ↓
                                     Timeout Control & Fetch Exec
                                              ↓
                                   ┌──────────┴──────────┐
                             [Success]                 [Error]
                                 │                         │
                        Return Response Data       Check status == 401?
                                 │                 ┌───────┴───────┐
                                 │               [Yes]            [No]
                                 │                 │               │
                                 │         Try Token Refresh   Propagate Error
                                 │         ┌───────┴───────┐       │
                                 │      [Success]       [Fail]     │
                                 │         │               │       │
                                 │     Retry Req     Clear Storage │
                                 │         │         Redirect Login│
                                 └─────────┴───────────────┴───────┘
                                           ↓
                                Update Component UI State
```

### 3. Form Submission Flow

```
User Input → Form Component State → Zod validation check
                                         ↓
                                   ┌─────┴─────┐
                               [Valid]     [Invalid]
                                   │           │
                          Service Call    Map Errors to Input
                                   │           │
                           API Request     Display Errors
                                   │
                           Response Success?
                           ┌───────┴───────┐
                        [Yes]             [No]
                          │                 │
                      Update UI          Trigger Toast Alert
```

## Component Architecture

### Component Hierarchy

```
RootLayout (app/layout.tsx)
├─ ErrorBoundary
├─ ThemeProvider
├─ TooltipProvider
└─ AuthProvider
   └─ Page Content
      └─ AdminLayout (app/(admin)/layout.tsx)
         ├─ Sidebar (Responsive primary navigation)
         ├─ Header (User profile, settings dropdown, theme togglers, search)
         ├─ Main Content Area
         │  └─ Page Component
         │     ├─ KPICard Grid (KPI analytics)
         │     ├─ PageHeader (Actions & breadcrumb metadata)
         │     ├─ Filters / FilterBar
         │     ├─ DataTable (Custom pagination UI)
         │     └─ Modal dialogs / forms (ConfirmDialog, SKUPreviewModal)
         └─ Footer
```

## Core Domain Systems

### 1. SKU & Barcode Generation System
* **Dynamic Code Lookups (`sku-codes.ts`)**: Integrates with `/categories` and `/colors` to load code prefixes (e.g., "TSH" for T-Shirts, "BLK" for Black). If not explicitly configured, fallback logic automatically extracts uppercase characters.
* **Variant Combinations (`sku-generator.ts`)**: When establishing a matrix of variants (combinations of Color, Size), the system performs a cross-join operation to construct unique SKU identifiers matching the schema: `[CategoryCode]-[ModelStyle]-[ColorCode]-[Size]`.
* **JsBarcode Integration (`barcode-system.ts`)**: Generates Code128 graphical barcodes based on SKUs for scanner readiness.
* **Format Printing (`label-printer.ts`)**: Standardizes printed labels matching physical specifications, providing options for Thermal Roll formatting or standard A4 sheets.

### 2. Inventory & Stock Management
* **FIFO Transaction Engine (`stock-movements.ts`)**: Tracks historical logs of stock movements categorized by `IN` (restock/supplier return), `OUT` (customer purchase/scrap), or `ADJUST` (manual corrections). Calculates stock valuation based on quantity and purchase cost.
* **Manually Adjust Stock (`stock-management/`)**: Quick forms allowing store operators to update inventory levels for a particular size/SKU manually or via barcode search.
* **Physical Barcode Scanning (`inventory/scanner/`)**: Handles scanning inputs using keyboard emulation or device cameras to instantly search, update, or log movements.

### 3. Soft Delete & Trash System
* **Safety First Pattern**: Instead of immediate hard deletion, critical tables (products, categories, colors, fabrics, etc.) are soft-deleted by setting a `deletedAt` timestamp.
* **Admin Trash Bin (`trash/`)**: The Panel contains a global Trash view fetching items marked with `deletedAt`. Admin users can review soft-deleted records and trigger either restoration or permanent removal.

### 4. Consolidated Reporting & KPI Metrics
* **Inventory Reports**: Focuses on aggregate stock valuation, quantity summaries, and identifying items near low-stock thresholds.
* **Products Reports**: Shows listing analytics, highlighting active vs. draft status distribution and individual SKU views.
* **Sales Reports**: Gathers billing data (total revenue, average order value, payment status distribution).

## Security Architecture

### Authentication Layers

```
┌────────────────────────────────────────────────────────┐
│ 1. Routing Redirection & Guards (Context Layer)        │
│    - Checks active User context on load                │
│    - Root redirect to /login if token is missing       │
├────────────────────────────────────────────────────────┤
│ 2. API Request Interceptors (Client Network)           │
│    - Automatic cookie inclusion on cross-origin calls  │
│    - Silent refresh token execution upon 401 returns   │
│    - Force login redirects when refresh fails          │
├────────────────────────────────────────────────────────┤
│ 3. Token Validity Monitor (Service Background)         │
│    - Polling validation checking every 30 seconds      │
│    - Clear session states if cookies expire            │
├────────────────────────────────────────────────────────┤
│ 4. Form Schemas Validation (Zod Engine)                │
│    - Checks bounds, emails formats, phone numbers      │
│    - Form field validation feedback prior to sending  │
└────────────────────────────────────────────────────────┘
```

* **Access Control**: Relies on secure HttpOnly session cookies issued by the server, protecting tokens from client-side script inspection (mitigating XSS vulnerabilities).
* **Local State Cache**: LocalStorage retains the serialized user profile metadata for navigation display and dashboard access metrics, completely separated from authorization credentials.

## Performance Architecture

### Optimization Strategies

1. **Next.js App Router Code Splitting**: Standard code splitting per route is handled by Next.js compiler output.
2. **Lazy Loading Services**: Heavy libraries or services are imported dynamically (`import()`) when needed, such as importing category and color mappings within `initializeSkuCodes` inside `sku-codes.ts`.
3. **Debounced Search Inputs (`useDebounce`)**: Restricts frequent API queries by delaying searches until the user stops typing for 300ms.
4. **Optimized Table Rendering**: Offsets and pagination bounds calculations happen through custom hooks (`usePagination`, `useFilters`) ensuring sub-slicing does not overload client memory.
5. **State Memoization**: Utilizes `useMemo` blocks for search filtering and statistics aggregates.

## Error Handling Architecture

### Error Boundaries

* **Global Error Boundary (`components/common/ErrorBoundary.tsx`)**: Placed at the root page wrapper of `app/layout.tsx`. Catches runtime uncaught errors in child components, rendering a clean error description, stack traces (only in development), and reload triggers without crashing the web page.
* **Network Error Resiliency**: The central `apiClient` performs up to three request retries using exponential delay backoff. It automatically avoids retrying `4xx` client errors, focusing on network drops or temporary `5xx` server faults.
* **Form Failures handling**: SweetAlert2 toast popups and localized form alerts display validation errors received directly from Zod validations or backend API responses.

## Configuration Management

### Environment Config Wrapper

All configuration variables are centered in `admin/src/lib/config.ts`, ensuring validation, correct types, defaults, and clean consumption:

```typescript
export const config = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  apiTimeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || '10000', 10),
  appName: process.env.NEXT_PUBLIC_APP_NAME || 'Orouwan Admin',
  // ... Max file size constraints, pagination parameters, feature flags
} as const;
```

## Testing Strategy (Planned)

```
         ┌─────────┐
         │  E2E    │  10% - Playwright
         ├─────────┤
         │Integration│ 20% - React Testing Library
         ├─────────┤
         │  Unit   │  70% - Jest
         └─────────┘
```

* **Unit Testing**: Focuses on deterministic utilities (`helpers.ts`, `sku-generator.ts`, `stock-movements.ts`).
* **Integration Testing**: Testing page behaviors, dialog modals, and custom hooks (`useFilters`, `usePagination`).

## Deployment Architecture

```
npm run build
     ↓
Next.js Build Process
     ↓
TypeScript Compilation & Static optimization
     ↓
Optimized Build assets (.next/)
     ↓
Deploy to Production (Vercel, Docker or traditional PM2 servers)
```

## Future Enhancements

### Phase 2 (Next Sprint)
- [ ] React Query/SWR integration for state queries cache
- [ ] Jest & React Testing Library configuration
- [ ] Prettier code style integration
- [ ] Virtual scrolling integration for large tables

### Phase 3 (Future)
- [ ] Accessibility standards review (WCAG)
- [ ] Internationalization (i18n) support
- [ ] Offline support via Service Workers
- [ ] WebSocket connections for live notifications

---

**Architecture Version**: 2.1.0  
**Last Updated**: June 6, 2026  
**Maintained By**: Development Team
