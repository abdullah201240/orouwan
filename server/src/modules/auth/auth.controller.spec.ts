import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../redis/redis.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: { [key: string]: jest.Mock };
  let jwtService: { [key: string]: jest.Mock };
  let configService: { get: jest.Mock };

  const mockRes = () =>
    ({
      setCookie: jest.fn(),
      clearCookie: jest.fn(),
      send: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
    }) as any;

  beforeEach(async () => {
    authService = {
      login: jest.fn(),
      refreshToken: jest.fn(),
      logout: jest.fn().mockResolvedValue({ message: 'Logged out successfully' }),
      revokeAllSessions: jest.fn(),
      getSessions: jest.fn(),
      changePassword: jest.fn(),
      updateProfile: jest.fn(),
      forgotPassword: jest.fn(),
      resetPassword: jest.fn(),
      validateResetToken: jest.fn(),
    };

    jwtService = {
      decode: jest.fn(),
      verify: jest.fn(),
    };

    configService = {
      get: jest.fn().mockImplementation((key: string) => {
        const map: Record<string, string> = {
          JWT_SECRET: 'test-access-secret',
          JWT_REFRESH_SECRET: 'test-refresh-secret',
          'env.jwtSecret': 'test-access-secret',
          'env.jwtRefreshSecret': 'test-refresh-secret',
        };
        return map[key];
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
        { provide: RedisService, useValue: { get: jest.fn(), set: jest.fn() } },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── login ────────────────────────────────────────────────────────────

  describe('login', () => {
    it('sets cookies and returns user data without tokens', async () => {
      const loginResult = {
        user: { id: 'u1', name: 'Admin', email: 'admin@test.com' },
        accessToken: 'at-123',
        refreshToken: 'rt-456',
      };
      authService.login.mockResolvedValue(loginResult);
      const res = mockRes();

      await controller.login(
        { email: 'admin@test.com', password: 'pass' },
        'Mozilla/5.0',
        '192.168.1.1',
        res,
      );

      expect(authService.login).toHaveBeenCalledWith(
        { email: 'admin@test.com', password: 'pass' },
        { userAgent: 'Mozilla/5.0', ip: '192.168.1.1' },
      );
      expect(res.setCookie).toHaveBeenCalledWith(
        'access_token',
        'at-123',
        expect.objectContaining({
          httpOnly: true,
          path: '/',
          maxAge: 24 * 60 * 60,
        }),
      );
      expect(res.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        'rt-456',
        expect.objectContaining({
          httpOnly: true,
          path: '/auth/refresh',
          maxAge: 7 * 24 * 60 * 60,
        }),
      );
      // Tokens must be stripped from the response body
      expect(res.send).toHaveBeenCalledWith(
        expect.not.objectContaining({ accessToken: expect.anything() }),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.not.objectContaining({ refreshToken: expect.anything() }),
      );
      expect(res.send).toHaveBeenCalledWith(
        expect.objectContaining({
          user: { id: 'u1', name: 'Admin', email: 'admin@test.com' },
        }),
      );
    });

    it('uses Unknown for missing user-agent and ip headers', async () => {
      authService.login.mockResolvedValue({
        user: { id: 'u1' },
        accessToken: 'at',
        refreshToken: 'rt',
      });
      const res = mockRes();

      await controller.login({} as any, undefined, undefined, res);

      expect(authService.login).toHaveBeenCalledWith(
        {},
        { userAgent: 'Unknown', ip: 'Unknown' },
      );
    });
  });

  // ─── refresh ──────────────────────────────────────────────────────────

  describe('refresh', () => {
    it('returns 401 when no refresh token cookie', async () => {
      const res = mockRes();
      const req = { cookies: {} } as any;

      await controller.refresh(req, undefined, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(authService.refreshToken).not.toHaveBeenCalled();
    });

    it('refreshes token and sets new cookies', async () => {
      const refreshResult = {
        user: { id: 'u1' },
        accessToken: 'new-at',
        refreshToken: 'new-rt',
      };
      authService.refreshToken.mockResolvedValue(refreshResult);
      const res = mockRes();
      const req = { cookies: { refresh_token: 'old-rt' } } as any;

      await controller.refresh(req, 'UA', res);

      expect(authService.refreshToken).toHaveBeenCalledWith('old-rt');
      expect(res.setCookie).toHaveBeenCalledWith(
        'access_token',
        'new-at',
        expect.objectContaining({
          httpOnly: true,
          path: '/',
          maxAge: 24 * 60 * 60,
        }),
      );
      expect(res.setCookie).toHaveBeenCalledWith(
        'refresh_token',
        'new-rt',
        expect.objectContaining({
          httpOnly: true,
          path: '/auth/refresh',
          maxAge: 7 * 24 * 60 * 60,
        }),
      );
      // Tokens stripped from response
      expect(res.send).toHaveBeenCalledWith(
        expect.not.objectContaining({ accessToken: expect.anything() }),
      );
    });
  });

  // ─── logout ───────────────────────────────────────────────────────────

  describe('logout', () => {
    it('verifies access_token signature (ignoring expiration), clears cookies, and revokes session', async () => {
      const res = mockRes();
      jwtService.verify.mockReturnValue({ sub: 'u1', jti: 'session-1' });
      const req = {
        cookies: { access_token: 'at', refresh_token: 'rt' },
      } as any;

      await controller.logout(req, res);

      expect(res.clearCookie).toHaveBeenCalledWith('access_token', {
        path: '/',
      });
      expect(res.clearCookie).toHaveBeenCalledWith('refresh_token', {
        path: '/auth/refresh',
      });
      expect(jwtService.decode).not.toHaveBeenCalled();
      expect(jwtService.verify).toHaveBeenCalledWith('at', {
        secret: 'test-access-secret',
        ignoreExpiration: true,
      });
      expect(authService.logout).toHaveBeenCalledWith('u1', 'session-1');
      expect(res.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    it('falls back to verifying refresh_token with refresh secret when access_token is absent', async () => {
      const res = mockRes();
      jwtService.verify.mockReturnValue({ sub: 'u2', jti: 'session-2' });
      const req = {
        cookies: { refresh_token: 'rt' },
      } as any;

      await controller.logout(req, res);

      expect(jwtService.decode).not.toHaveBeenCalled();
      expect(jwtService.verify).toHaveBeenCalledWith('rt', {
        secret: 'test-refresh-secret',
        ignoreExpiration: true,
      });
      expect(authService.logout).toHaveBeenCalledWith('u2', 'session-2');
      expect(res.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    it('ignores forged/tampered tokens that fail signature verification and still clears cookies', async () => {
      const res = mockRes();
      jwtService.verify.mockImplementation(() => {
        throw new Error('invalid signature');
      });
      const req = {
        cookies: { access_token: 'forged-at', refresh_token: 'forged-rt' },
      } as any;

      await controller.logout(req, res);

      expect(jwtService.decode).not.toHaveBeenCalled();
      expect(authService.logout).not.toHaveBeenCalled();
      expect(res.clearCookie).toHaveBeenCalledTimes(2);
      expect(res.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    it('succeeds even when no cookies exist', async () => {
      const res = mockRes();
      const req = { cookies: {} } as any;

      await controller.logout(req, res);

      expect(res.clearCookie).toHaveBeenCalled();
      expect(jwtService.verify).not.toHaveBeenCalled();
      expect(jwtService.decode).not.toHaveBeenCalled();
      expect(authService.logout).not.toHaveBeenCalled();
      expect(res.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    it('succeeds even when token revocation throws', async () => {
      const res = mockRes();
      jwtService.verify.mockReturnValue({ sub: 'u1', jti: 's1' });
      authService.logout.mockRejectedValue(new Error('DB error'));
      const req = { cookies: { access_token: 'at' } } as any;

      await controller.logout(req, res);

      // Must still succeed — logout swallows errors
      expect(res.send).toHaveBeenCalledWith({
        message: 'Logged out successfully',
      });
    });

    it('skips logout when verified token has no jti', async () => {
      const res = mockRes();
      jwtService.verify.mockReturnValue({ sub: 'u1' }); // no jti
      const req = { cookies: { access_token: 'at' } } as any;

      await controller.logout(req, res);

      expect(authService.logout).not.toHaveBeenCalled();
    });
  });

  // ─── revokeAll ────────────────────────────────────────────────────────

  describe('revokeAll', () => {
    it('revokes sessions and clears cookies', async () => {
      authService.revokeAllSessions.mockResolvedValue(undefined);
      const res = mockRes();
      const req = { user: { id: 'u1' } } as any;

      await controller.revokeAll(req, res);

      expect(authService.revokeAllSessions).toHaveBeenCalledWith('u1');
      expect(res.clearCookie).toHaveBeenCalledTimes(2);
      expect(res.send).toHaveBeenCalledWith({
        message: 'All sessions revoked successfully',
      });
    });
  });

  // ─── getSessions ──────────────────────────────────────────────────────

  describe('getSessions', () => {
    it('delegates to authService with user id', async () => {
      const sessions = [{ id: 's1', userAgent: 'Chrome' }];
      authService.getSessions.mockResolvedValue(sessions);
      const req = { user: { id: 'u1' } } as any;

      const result = controller.getSessions(req);

      expect(authService.getSessions).toHaveBeenCalledWith('u1');
      await expect(result).resolves.toEqual(sessions);
    });
  });

  // ─── changePassword ───────────────────────────────────────────────────

  describe('changePassword', () => {
    it('delegates to authService', async () => {
      authService.changePassword.mockResolvedValue({ message: 'ok' });
      const req = { user: { id: 'u1' } } as any;
      const dto = { currentPassword: 'old', newPassword: 'new' } as any;

      const result = controller.changePassword(req, dto);

      expect(authService.changePassword).toHaveBeenCalledWith('u1', dto);
      await expect(result).resolves.toEqual({ message: 'ok' });
    });
  });

  // ─── me ───────────────────────────────────────────────────────────────

  describe('me', () => {
    it('returns req.user directly', () => {
      const user = { id: 'u1', name: 'Admin', email: 'admin@test.com' };
      const req = { user } as any;

      const result = controller.me(req);

      expect(result).toEqual(user);
    });
  });

  // ─── updateProfile ────────────────────────────────────────────────────

  describe('updateProfile', () => {
    it('delegates to authService', async () => {
      authService.updateProfile.mockResolvedValue({ id: 'u1', name: 'New' });
      const req = { user: { id: 'u1' } } as any;
      const dto = { name: 'New' } as any;

      const result = controller.updateProfile(req, dto);

      expect(authService.updateProfile).toHaveBeenCalledWith('u1', dto);
      await expect(result).resolves.toEqual({ id: 'u1', name: 'New' });
    });
  });

  // ─── forgotPassword ───────────────────────────────────────────────────

  describe('forgotPassword', () => {
    it('delegates to authService', async () => {
      authService.forgotPassword.mockResolvedValue({ message: 'sent' });
      const dto = { email: 'user@test.com' } as any;

      const result = await controller.forgotPassword(dto);

      expect(authService.forgotPassword).toHaveBeenCalledWith(dto);
      expect(result).toEqual({ message: 'sent' });
    });
  });

  // ─── resetPassword ────────────────────────────────────────────────────

  describe('resetPassword', () => {
    it('delegates to authService', async () => {
      authService.resetPassword.mockResolvedValue({ message: 'reset' });
      const dto = { token: 'tok', password: 'new' } as any;

      const result = await controller.resetPassword(dto);

      expect(authService.resetPassword).toHaveBeenCalledWith(dto);
      expect(result).toEqual({ message: 'reset' });
    });
  });

  // ─── validateResetToken ───────────────────────────────────────────────

  describe('validateResetToken', () => {
    it('delegates to authService', async () => {
      authService.validateResetToken.mockResolvedValue({ valid: true });

      const result = await controller.validateResetToken('my-token');

      expect(authService.validateResetToken).toHaveBeenCalledWith('my-token');
      expect(result).toEqual({ valid: true });
    });
  });
});
