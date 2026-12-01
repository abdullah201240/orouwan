import { registerAs } from '@nestjs/config';

export interface EnvironmentConfig {
  nodeEnv: string;
  port: number;
  host: string;
  baseUrl: string;
  databaseUrl: string;
  dbPoolMax: number;
  dbPoolMin: number;
  dbIdleTimeout: number;
  dbConnectionTimeout: number;
  redisUrl?: string;
  redisHost: string;
  redisPort: number;
  redisPassword?: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  jwtRefreshSecret: string;
  jwtRefreshExpiresIn: string;
  corsOrigin: string;
  uploadDir: string;
  imagekitPublicKey?: string;
  imagekitPrivateKey?: string;
  imagekitUrlEndpoint?: string;
}

function validateEnv(key: string, fallback?: string): string {
  const value = process.env[key] || fallback;
  if (!value) {
    throw new Error(`Environment variable ${key} is required but not set`);
  }
  return value;
}

export const envConfig = registerAs('env', (): EnvironmentConfig => {
  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '8000', 10),
    host: process.env.HOST || '0.0.0.0',
    baseUrl: process.env.BASE_URL || 'http://localhost:8000',
    databaseUrl: validateEnv('DATABASE_URL'),
    dbPoolMax: parseInt(process.env.DB_POOL_MAX || '20', 10),
    dbPoolMin: parseInt(process.env.DB_POOL_MIN || '2', 10),
    dbIdleTimeout: parseInt(process.env.DB_IDLE_TIMEOUT || '30000', 10),
    dbConnectionTimeout: parseInt(
      process.env.DB_CONNECTION_TIMEOUT || '5000',
      10,
    ),
    redisUrl: process.env.REDIS_URL,
    redisHost: process.env.REDIS_HOST || 'localhost',
    redisPort: parseInt(process.env.REDIS_PORT || '6379', 10),
    redisPassword: process.env.REDIS_PASSWORD || undefined,
    jwtSecret: validateEnv('JWT_SECRET'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
    jwtRefreshSecret: validateEnv('JWT_REFRESH_SECRET'),
    jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    uploadDir: process.env.UPLOAD_DIR || './uploads',
    imagekitPublicKey: process.env.IMAGEKIT_PUBLIC_KEY || undefined,
    imagekitPrivateKey: process.env.IMAGEKIT_PRIVATE_KEY || undefined,
    imagekitUrlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT || undefined,
  };
});
