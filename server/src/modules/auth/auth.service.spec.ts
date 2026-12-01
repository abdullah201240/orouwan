import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { StorageService } from '../storage/storage.service';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt', () => ({
  compare: jest.fn().mockResolvedValue(true),
  hash: jest.fn().mockResolvedValue('hashed'),
}));

describe('AuthService', () => {
  let service: AuthService;

  const mockPrismaService = {
    employee: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn().mockReturnValue('mock-jwt-token'),
    verify: jest.fn().mockReturnValue({
      sub: '1',
      email: 'test@test.com',
      type: 'refresh',
      jti: 'mock-jti',
      familyId: 'mock-family',
      deviceId: 'mock-device',
    }),
  };

  const mockConfigService = {
    get: jest.fn().mockImplementation((key: string) => {
      const configMap: Record<string, string> = {
        JWT_SECRET: 'test-secret',
        JWT_REFRESH_SECRET: 'test-refresh-secret',
        JWT_EXPIRES_IN: '24h',
        JWT_REFRESH_EXPIRES_IN: '7d',
        'env.jwtExpiresIn': '24h',
        'env.jwtRefreshExpiresIn': '7d',
      };
      return configMap[key];
    }),
  };

  const mockRedisService = {
    exists: jest.fn().mockResolvedValue(false),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
    incrWithExpiry: jest.fn().mockResolvedValue(1),
    ttl: jest.fn().mockResolvedValue(900),
    hset: jest.fn().mockResolvedValue(1),
    hget: jest.fn().mockResolvedValue(null),
    hgetall: jest.fn().mockResolvedValue({}),
    hdel: jest.fn().mockResolvedValue(1),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: mockJwtService },
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: RedisService, useValue: mockRedisService },
        {
          provide: StorageService,
          useValue: {
            formatImageUrl: jest.fn(),
            uploadFile: jest.fn(),
            deleteFile: jest.fn(),
          },
        },
        { provide: 'BullQueue_email-queue', useValue: { add: jest.fn() } },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('should login successfully with valid credentials', async () => {
      const loginDto = { email: 'test@test.com', password: 'password123' };

      mockPrismaService.employee.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@test.com',
        name: 'Test User',
        status: 'active',
        password: '$2b$10$hashedpassword',
        mustChangePassword: false,
      });

      mockPrismaService.employee.update.mockResolvedValue({});

      const result = await service.login(loginDto);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('mustChangePassword');
    });

    it('should throw unauthorized for non-existent email', async () => {
      const loginDto = { email: 'notfound@test.com', password: 'password123' };

      mockPrismaService.employee.findUnique.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        'Invalid credentials',
      );
    });

    it('should throw unauthorized for inactive user', async () => {
      const loginDto = { email: 'test@test.com', password: 'password123' };

      mockPrismaService.employee.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@test.com',
        status: 'inactive',
        password: '$2b$10$hashedpassword',
      });

      await expect(service.login(loginDto)).rejects.toThrow(
        'Account is not active',
      );
    });
  });

  describe('validateUser', () => {
    it('should return user for valid ID', async () => {
      const mockUser = {
        id: '1',
        name: 'Test User',
        email: 'test@test.com',
        status: 'active',
      };

      mockPrismaService.employee.findUnique.mockResolvedValue(mockUser);

      const result = await service.validateUser('1');

      expect(result).toEqual(mockUser);
    });

    it('should throw for inactive user', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue({
        id: '1',
        status: 'inactive',
      });

      await expect(service.validateUser('1')).rejects.toThrow();
    });
  });

  describe('token revocation and blacklist', () => {
    it('isTokenBlacklisted returns true after logout revokes the token', async () => {
      const store = new Map<string, string>();
      mockRedisService.set.mockImplementation((key: string, value: string) => {
        store.set(key, value);
        return Promise.resolve('OK');
      });
      mockRedisService.exists.mockImplementation((key: string) =>
        Promise.resolve(store.has(key)),
      );

      await service.logout('user-1', 'jti-123');

      const blacklisted = await service.isTokenBlacklisted('jti-123');
      expect(blacklisted).toBe(true);
      expect(mockRedisService.exists).toHaveBeenCalledWith(
        'token:blacklist:jti-123:access',
      );
    });

    it('isTokenBlacklisted returns true after revokeToken(jti, "access")', async () => {
      const store = new Map<string, string>();
      mockRedisService.set.mockImplementation((key: string, value: string) => {
        store.set(key, value);
        return Promise.resolve('OK');
      });
      mockRedisService.exists.mockImplementation((key: string) =>
        Promise.resolve(store.has(key)),
      );

      await (service as any).revokeToken('jti-access-only', 'access');

      expect(await service.isTokenBlacklisted('jti-access-only')).toBe(true);
      expect(await service.isTokenBlacklisted('jti-other')).toBe(false);
    });
  });
});
