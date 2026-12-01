/**
 * Environment Configuration
 * Centralized config management with type safety
 */

export const config = {
  // API
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  apiTimeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || '10000', 10),

  // App
  appName: process.env.NEXT_PUBLIC_APP_NAME || 'Orouwan Admin',
  appVersion: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',

  // Auth
  authTokenExpiry: parseInt(process.env.NEXT_PUBLIC_AUTH_TOKEN_EXPIRY || '86400', 10),
  refreshTokenExpiry: parseInt(process.env.NEXT_PUBLIC_REFRESH_TOKEN_EXPIRY || '604800', 10), // 7 days

  // File Upload
  maxFileSize: parseInt(process.env.NEXT_PUBLIC_MAX_FILE_SIZE || '5242880', 10), // 5MB
  allowedFileTypes: (process.env.NEXT_PUBLIC_ALLOWED_FILE_TYPES || 'image/jpeg,image/png,image/webp,image/gif').split(','),

  // Pagination
  defaultPageSize: parseInt(process.env.NEXT_PUBLIC_DEFAULT_PAGE_SIZE || '10', 10),
  pageSizeOptions: (process.env.NEXT_PUBLIC_PAGE_SIZE_OPTIONS || '10,20,50,100').split(',').map(Number),

  // Feature Flags
  enableAnalytics: process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === 'true',
  enableNotifications: process.env.NEXT_PUBLIC_ENABLE_NOTIFICATIONS !== 'false',

  // Environment
  isDevelopment: process.env.NODE_ENV === 'development',
  isProduction: process.env.NODE_ENV === 'production',
} as const;

// Type for config
export type Config = typeof config;
