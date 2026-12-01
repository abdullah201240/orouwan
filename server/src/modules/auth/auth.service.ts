import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { StorageService } from '../storage/storage.service';
import {
  LoginDto,
  ChangePasswordDto,
  UpdateProfileDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import * as crypto from 'crypto';
import { hashPassword } from 'better-auth/crypto';

interface RefreshPayload {
  sub: string;
  email: string;
  type: string;
  jti: string;
  familyId: string;
  deviceId: string;
}

interface DeviceInfo {
  browser?: string;
  os?: string;
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly TOKEN_BLACKLIST_PREFIX = 'token:blacklist:';
  private readonly SESSION_PREFIX = 'session:';
  private readonly FAILED_ATTEMPTS_PREFIX = 'auth:failed:';
  private readonly LOCKOUT_PREFIX = 'auth:lockout:';
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION = 15 * 60;
  private readonly REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
    private readonly storage: StorageService,
    @InjectQueue('email-queue') private readonly emailQueue: Queue,
  ) {}

  async login(loginDto: LoginDto, deviceInfo?: DeviceInfo) {
    const { email, password } = loginDto;
    const emailKey = email.toLowerCase();

    await this.checkAccountLockout(emailKey);

    const employee = await this.prisma.employee.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        password: true,
        image: true,
        imageKitId: true,
        mustChangePassword: true,
      },
    });

    if (!employee) {
      await this.recordFailedAttempt(emailKey);
      throw new UnauthorizedException('Invalid credentials');
    }

    if (employee.status !== 'active') {
      throw new UnauthorizedException('Account is not active');
    }

    const isValid = await bcrypt.compare(password, employee.password);

    if (!isValid) {
      await this.recordFailedAttempt(emailKey);
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.clearFailedAttempts(emailKey);

    const accessTokenId = uuidv4();
    const refreshTokenId = uuidv4();
    const deviceId = deviceInfo?.userAgent || 'unknown';

    const accessToken = this.generateAccessToken(
      employee.id,
      employee.email,
      accessTokenId,
    );
    const refreshToken = this.generateRefreshToken(
      employee.id,
      employee.email,
      refreshTokenId,
      refreshTokenId,
      deviceId,
    );

    await this.prisma.employee.update({
      where: { id: employee.id },
      data: { lastLoginAt: new Date() },
    });

    await this.storeSession(
      employee.id,
      accessTokenId,
      refreshTokenId,
      deviceInfo,
    );

    return {
      accessToken,
      refreshToken,
      mustChangePassword: employee.mustChangePassword,
      expiresIn: this.config.get<string>('env.jwtExpiresIn') || '24h',
      refreshExpiresIn:
        this.config.get<string>('env.jwtRefreshExpiresIn') || '7d',
      user: {
        id: employee.id,
        name: employee.name,
        email: employee.email,
        image: this.storage.formatImageUrl(employee.image, employee.imageKitId),
        imageKitId: employee.imageKitId,
      },
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify<RefreshPayload>(refreshToken, {
        secret: this.config.get('JWT_REFRESH_SECRET'),
      });

      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }

      const employee = await this.prisma.employee.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
        },
      });

      if (!employee || employee.status !== 'active') {
        throw new UnauthorizedException('User not found or inactive');
      }

      const isValidSession = await this.validateSession(
        payload.sub,
        payload.jti,
      );
      if (!isValidSession) {
        await this.revokeAllSessions(payload.sub);
        throw new UnauthorizedException('Session expired or revoked');
      }

      await this.revokeToken(payload.jti, 'access');

      const accessTokenId = uuidv4();
      const newRefreshTokenId = uuidv4();

      const newAccessToken = this.generateAccessToken(
        employee.id,
        employee.email,
        accessTokenId,
      );
      const newRefreshToken = this.generateRefreshToken(
        employee.id,
        employee.email,
        newRefreshTokenId,
        payload.familyId,
        payload.deviceId,
      );

      await this.rotateSession(
        employee.id,
        payload.jti,
        accessTokenId,
        newRefreshTokenId,
      );

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        expiresIn: this.config.get<string>('env.jwtExpiresIn') || '24h',
        refreshExpiresIn:
          this.config.get<string>('env.jwtRefreshExpiresIn') || '7d',
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async logout(userId: string, tokenJti: string) {
    await this.revokeToken(tokenJti, 'all');
    await this.removeSession(userId, tokenJti);
    return { message: 'Logged out successfully' };
  }

  async revokeAllSessions(userId: string) {
    await this.revokeTokenByUser(userId);
    await this.redis.del(this.getSessionKey(userId));
    return { message: 'All sessions revoked successfully' };
  }

  async getSessions(userId: string) {
    const sessions = await this.redis.hgetall(this.getSessionKey(userId));
    const sessionList = Object.entries(sessions).map(([sessionId, data]) => {
      const parsed = JSON.parse(data) as Record<string, unknown>;
      return {
        sessionId,
        device: parsed.device as string,
        ip: parsed.ip as string,
        lastActive: parsed.lastActive as string,
        createdAt: parsed.createdAt as string,
      };
    });
    return { sessions: sessionList };
  }

  async changePassword(
    employeeId: string,
    changePasswordDto: ChangePasswordDto,
  ) {
    const { currentPassword, newPassword, confirmPassword } = changePasswordDto;

    if (newPassword !== confirmPassword) {
      throw new BadRequestException('New passwords do not match');
    }

    if (newPassword.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters');
    }

    const employee = await this.prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      throw new UnauthorizedException('Employee not found');
    }

    const isValid = await bcrypt.compare(currentPassword, employee.password);

    if (!isValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.prisma.employee.update({
      where: { id: employeeId },
      data: {
        password: hashedPassword,
        mustChangePassword: false,
      },
    });

    await this.revokeAllSessions(employeeId);

    return { message: 'Password changed successfully' };
  }

  async updateProfile(userId: string, updateDto: UpdateProfileDto) {
    const employee = await this.prisma.employee.findUnique({
      where: { id: userId },
    });

    if (!employee) {
      throw new UnauthorizedException('Employee not found');
    }

    const updated = await this.prisma.employee.update({
      where: { id: userId },
      data: {
        name: updateDto.name,
        phone: updateDto.phone,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        imageKitId: true,
      },
    });

    updated.image = this.storage.formatImageUrl(
      updated.image,
      updated.imageKitId,
    );
    return updated;
  }

  async validateUser(userId: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        imageKitId: true,
        status: true,
        department: { select: { id: true, name: true } },
        designation: { select: { id: true, title: true } },
      },
    });

    if (!employee || employee.status !== 'active') {
      throw new UnauthorizedException('User not found or inactive');
    }

    employee.image = this.storage.formatImageUrl(
      employee.image,
      employee.imageKitId,
    );

    return employee;
  }

  async isTokenBlacklisted(
    jti: string,
    type: 'access' | 'refresh' = 'access',
  ): Promise<boolean> {
    return this.redis.exists(`${this.getBlacklistKey(jti)}:${type}`);
  }

  private generateAccessToken(sub: string, email: string, jti: string): string {
    return this.jwtService.sign(
      { sub, email, type: 'access', jti },
      {
        secret: this.config.get('JWT_SECRET'),
        expiresIn: this.config.get('JWT_EXPIRES_IN') || '24h',
      },
    );
  }

  private generateRefreshToken(
    sub: string,
    email: string,
    jti: string,
    familyId: string,
    deviceId: string,
  ): string {
    return this.jwtService.sign(
      { sub, email, type: 'refresh', jti, familyId, deviceId },
      {
        secret: this.config.get('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN') || '7d',
      },
    );
  }

  private getSessionKey(userId: string): string {
    return `${this.SESSION_PREFIX}${userId}`;
  }

  private getBlacklistKey(jti: string): string {
    return `${this.TOKEN_BLACKLIST_PREFIX}${jti}`;
  }

  private async storeSession(
    userId: string,
    accessJti: string,
    refreshJti: string,
    deviceInfo?: DeviceInfo,
  ) {
    const sessionKey = this.getSessionKey(userId);
    await this.redis.hset(
      sessionKey,
      accessJti,
      JSON.stringify({
        refreshJti,
        device: deviceInfo?.userAgent || 'Unknown',
        ip: deviceInfo?.ip || 'Unknown',
        browser: deviceInfo?.browser || 'Unknown',
        os: deviceInfo?.os || 'Unknown',
        createdAt: new Date().toISOString(),
        lastActive: new Date().toISOString(),
      }),
    );
  }

  private async rotateSession(
    userId: string,
    oldSessionId: string,
    newAccessJti: string,
    newRefreshJti: string,
  ) {
    await this.revokeToken(oldSessionId, 'all');
    const sessionKey = this.getSessionKey(userId);
    const oldSession = await this.redis.hget(sessionKey, oldSessionId);
    if (oldSession) {
      const sessionData = JSON.parse(oldSession) as Record<string, unknown>;
      await this.redis.hset(
        sessionKey,
        newAccessJti,
        JSON.stringify({
          ...sessionData,
          refreshJti: newRefreshJti,
          lastActive: new Date().toISOString(),
        }),
      );
      await this.redis.hdel(sessionKey, oldSessionId);
    }
  }

  private async removeSession(userId: string, sessionId: string) {
    const sessionKey = this.getSessionKey(userId);
    await this.redis.hdel(sessionKey, sessionId);
  }

  private async validateSession(
    userId: string,
    sessionId: string,
  ): Promise<boolean> {
    const sessionKey = this.getSessionKey(userId);
    const session = await this.redis.hget(sessionKey, sessionId);
    return session !== null;
  }

  private async revokeToken(jti: string, type: 'access' | 'refresh' | 'all') {
    const blacklistKey = this.getBlacklistKey(jti);
    if (type === 'all') {
      await this.redis.set(blacklistKey + ':access', '1', 86400);
      await this.redis.set(
        blacklistKey + ':refresh',
        '1',
        this.REFRESH_TOKEN_EXPIRY,
      );
    } else if (type === 'access') {
      await this.redis.set(blacklistKey + ':access', '1', 86400);
    } else {
      await this.redis.set(
        blacklistKey + ':refresh',
        '1',
        this.REFRESH_TOKEN_EXPIRY,
      );
    }
  }

  private async revokeTokenByUser(userId: string) {
    const sessionKey = this.getSessionKey(userId);
    const sessions = await this.redis.hgetall(sessionKey);
    const promises = Object.keys(sessions).map((sessionId) =>
      this.revokeToken(sessionId, 'all'),
    );
    await Promise.all(promises);
  }

  private async recordFailedAttempt(email: string) {
    const key = `${this.FAILED_ATTEMPTS_PREFIX}${email}`;
    const attempts = await this.redis.incrWithExpiry(
      key,
      this.LOCKOUT_DURATION,
    );

    if (attempts >= this.MAX_FAILED_ATTEMPTS) {
      await this.redis.set(
        `${this.LOCKOUT_PREFIX}${email}`,
        '1',
        this.LOCKOUT_DURATION,
      );
    }
  }

  private async clearFailedAttempts(email: string) {
    await this.redis.del(`${this.FAILED_ATTEMPTS_PREFIX}${email}`);
  }

  private async checkAccountLockout(email: string) {
    const lockoutKey = `${this.LOCKOUT_PREFIX}${email}`;
    const isLocked = await this.redis.exists(lockoutKey);

    if (isLocked) {
      const ttl = await this.redis.ttl(lockoutKey);
      throw new UnauthorizedException(
        `Account locked. Try again in ${Math.ceil(ttl / 60)} minutes`,
      );
    }
  }

  // ==================== PASSWORD RESET ====================

  async forgotPassword(dto: ForgotPasswordDto) {
    const { email } = dto;

    this.logger.log(`Forgot password request for: ${email}`);

    // Try to find employee first
    const employee = await this.prisma.employee.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
      },
    });

    // If employee found and active, send reset email
    if (employee && employee.status === 'active') {
      this.logger.log(
        `Employee found: ${employee.name} (${employee.email}) - Queuing reset email`,
      );
      await this.sendPasswordResetEmail(
        employee.email,
        employee.name,
        'employee',
      );
      return {
        message:
          'If an account exists with this email, a password reset link has been sent.',
      };
    }

    // Try to find user (Better Auth user)
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    // If user found, send reset email
    if (user) {
      this.logger.log(
        `User found: ${user.name} (${user.email}) - Queuing reset email`,
      );
      await this.sendPasswordResetEmail(user.email, user.name, 'user');
      return {
        message:
          'If an account exists with this email, a password reset link has been sent.',
      };
    }

    this.logger.log(`No account found for email: ${email} - Not sending email`);

    // Always return success message (security: don't reveal if email exists)
    return {
      message:
        'If an account exists with this email, a password reset link has been sent.',
    };
  }

  private async sendPasswordResetEmail(
    email: string,
    name: string,
    userType: 'employee' | 'user',
  ) {
    // Generate secure reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = 3600; // 1 hour in seconds

    // Store token in Redis with user type prefix
    await this.redis.set(
      `password-reset:${userType}:${resetToken}`,
      email,
      resetTokenExpiry,
    );

    // Generate reset link
    const userUrl =
      this.config.get<string>('NEXT_APP_URL') || 'http://localhost:3001';
    const resetLink = `${userUrl}/login?token=${resetToken}&type=${userType}`;

    // ✅ ADD PASSWORD RESET EMAIL TO QUEUE (Non-blocking)
    await this.emailQueue.add(
      'password-reset',
      {
        data: {
          email: email,
          name: name,
          resetLink,
          expiresInSeconds: resetTokenExpiry,
        },
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
      },
    );
  }

  async resetPassword(dto: ResetPasswordDto) {
    const { token, newPassword, confirmPassword } = dto;

    // Validate passwords match
    if (newPassword !== confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    // Validate password strength
    if (newPassword.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters');
    }

    // Try to retrieve email from Redis token (check both employee and user formats)
    let email = await this.redis.get(`password-reset:employee:${token}`);
    let userType: 'employee' | 'user' = 'employee';

    if (!email) {
      email = await this.redis.get(`password-reset:user:${token}`);
      userType = 'user';
    }

    if (!email) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    if (userType === 'employee') {
      // Reset employee password
      const employee = await this.prisma.employee.findUnique({
        where: { email },
      });

      if (!employee || employee.status !== 'active') {
        throw new BadRequestException('Employee not found or inactive');
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Update password and remove mustChangePassword flag
      await this.prisma.employee.update({
        where: { id: employee.id },
        data: {
          password: hashedPassword,
          mustChangePassword: false,
        },
      });

      // Revoke all sessions (force re-login)
      await this.revokeAllSessions(employee.id);
    } else {
      // For Better Auth users, update password in Account table
      const userWithAccount = await this.prisma.user.findUnique({
        where: { email },
        include: {
          accounts: {
            where: {
              providerId: 'credential',
            },
          },
        },
      });

      if (!userWithAccount || userWithAccount.accounts.length === 0) {
        throw new BadRequestException(
          'User account not found or uses social login',
        );
      }

      // Hash new password using Better Auth's hashing function
      const hashedPassword: string = await hashPassword(newPassword);

      // Update password in Account table (Better Auth stores passwords here)
      await this.prisma.account.update({
        where: {
          id: userWithAccount.accounts[0].id,
        },
        data: {
          password: hashedPassword,
        },
      });

      // Delete all sessions for this user (force re-login)
      await this.prisma.session.deleteMany({
        where: {
          userId: userWithAccount.id,
        },
      });
    }

    // Delete reset token from Redis
    await this.redis.del(`password-reset:${userType}:${token}`);

    return {
      message:
        'Password reset successfully. Please login with your new password.',
    };
  }

  async validateResetToken(token: string) {
    // Check both employee and user token formats
    const employeeEmail = await this.redis.get(
      `password-reset:employee:${token}`,
    );
    const userEmail = await this.redis.get(`password-reset:user:${token}`);

    if (!employeeEmail && !userEmail) {
      return { valid: false, message: 'Invalid or expired token' };
    }

    return { valid: true, message: 'Token is valid' };
  }
}
