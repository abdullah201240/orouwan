import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  UseGuards,
  Request,
  Headers,
  HttpCode,
  Res,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import {
  LoginDto,
  ChangePasswordDto,
  UpdateProfileDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';
import { RateLimitGuard } from './guards/rate-limit.guard';
import { FastifyReplyWithCookies } from '../../types/fastify-cookie';

interface DeviceInfo {
  browser?: string;
  os?: string;
  ip?: string;
  userAgent?: string;
}

@ApiTags('auth')
@Controller('auth')
@UseGuards(JwtAuthGuard)
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  @Post('login')
  @Public()
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @UseGuards(RateLimitGuard)
  async login(
    @Body() loginDto: LoginDto,
    @Headers('user-agent') userAgent?: string,
    @Headers('x-forwarded-for') forwardedFor?: string,
    @Res() res?: FastifyReplyWithCookies,
  ) {
    const deviceInfo: DeviceInfo = {
      userAgent: userAgent || 'Unknown',
      ip: forwardedFor || 'Unknown',
    };
    const result = await this.authService.login(loginDto, deviceInfo);

    // Set HttpOnly cookies for production-grade security
    const isProduction = process.env.NODE_ENV === 'production';

    res?.setCookie('access_token', result.accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 24 * 60 * 60, // 24 hours in seconds
      path: '/',
    });

    res?.setCookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
      path: '/auth/refresh',
    });

    // Return user data without tokens
    const {
      accessToken: _accessToken,
      refreshToken: _refreshToken,
      ...responseData
    } = result;
    void _accessToken;
    void _refreshToken;
    return res?.send(responseData);
  }

  @Post('refresh')
  @Public()
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiResponse({ status: 200, description: 'Tokens refreshed successfully' })
  @UseGuards(RateLimitGuard)
  async refresh(
    @Request() req: Request & { cookies?: { refresh_token?: string } },
    @Headers('user-agent') _userAgent?: string,
    @Res() res?: FastifyReplyWithCookies,
  ) {
    const refreshToken = req.cookies?.refresh_token;
    if (!refreshToken) {
      return res?.status(401).send({ message: 'Refresh token required' });
    }

    const result = await this.authService.refreshToken(refreshToken);

    const isProduction = process.env.NODE_ENV === 'production';

    res?.setCookie('access_token', result.accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 24 * 60 * 60,
      path: '/',
    });

    res?.setCookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60,
      path: '/auth/refresh',
    });

    const {
      accessToken: _accessToken2,
      refreshToken: _refreshToken2,
      ...responseData
    } = result;
    void _accessToken2;
    void _refreshToken2;
    return res?.send(responseData);
  }

  @Post('logout')
  @Public()
  @UseGuards()
  @HttpCode(200)
  @ApiOperation({ summary: 'Logout and revoke current session' })
  @ApiResponse({ status: 200, description: 'Logged out successfully' })
  @ApiBody({ required: false, schema: { type: 'object', properties: {} } })
  async logout(
    @Request()
    req: Request & {
      cookies?: { access_token?: string; refresh_token?: string };
    },
    @Res() res?: FastifyReplyWithCookies,
  ) {
    // Clear cookies regardless of token validity
    res?.clearCookie('access_token', { path: '/' });
    res?.clearCookie('refresh_token', { path: '/auth/refresh' });

    // Try to revoke token if a validly signed token exists
    try {
      const accessToken = req.cookies?.access_token;
      const refreshToken = req.cookies?.refresh_token;
      let verified: { sub?: string; jti?: string } | null = null;

      if (accessToken) {
        const accessSecret =
          this.config.get<string>('JWT_SECRET') ||
          this.config.get<string>('env.jwtSecret');
        try {
          verified = this.jwtService.verify<{ sub?: string; jti?: string }>(
            accessToken,
            {
              secret: accessSecret,
              ignoreExpiration: true,
            },
          );
        } catch {
          verified = null;
        }
      }

      if (!verified && refreshToken) {
        const refreshSecret =
          this.config.get<string>('JWT_REFRESH_SECRET') ||
          this.config.get<string>('env.jwtRefreshSecret');
        try {
          verified = this.jwtService.verify<{ sub?: string; jti?: string }>(
            refreshToken,
            {
              secret: refreshSecret,
              ignoreExpiration: true,
            },
          );
        } catch {
          verified = null;
        }
      }

      if (verified?.jti && verified?.sub) {
        await this.authService
          .logout(verified.sub, verified.jti)
          .catch(() => {});
      }
    } catch {
      // Logout must always succeed — ignore token revocation errors
    }

    return res?.send({ message: 'Logged out successfully' });
  }

  @Post('revoke-all')
  @HttpCode(200)
  @ApiOperation({ summary: 'Revoke all sessions (logout everywhere)' })
  @ApiResponse({ status: 200, description: 'All sessions revoked' })
  @UseGuards(JwtAuthGuard)
  async revokeAll(
    @Request() req: Request & { user: { id: string } },
    @Res() res?: FastifyReplyWithCookies,
  ) {
    await this.authService.revokeAllSessions(req.user.id);

    // Clear all cookies
    res?.clearCookie('access_token', { path: '/' });
    res?.clearCookie('refresh_token', { path: '/auth/refresh' });

    return res?.send({ message: 'All sessions revoked successfully' });
  }

  @Get('sessions')
  @ApiOperation({ summary: 'Get all active sessions' })
  @ApiResponse({ status: 200, description: 'List of active sessions' })
  @UseGuards(JwtAuthGuard)
  getSessions(@Request() req: Request & { user: { id: string } }) {
    return this.authService.getSessions(req.user.id);
  }

  @Post('change-password')
  @ApiOperation({ summary: 'Change current user password' })
  @ApiResponse({ status: 200, description: 'Password changed' })
  @UseGuards(JwtAuthGuard)
  changePassword(
    @Request() req: Request & { user: { id: string } },
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(req.user.id, changePasswordDto);
  }

  @Post('me')
  @ApiOperation({ summary: 'Get current user' })
  @ApiResponse({ status: 200, description: 'Current user data' })
  @UseGuards(JwtAuthGuard)
  me(
    @Request()
    req: Request & {
      user: { id: string; name: string; email: string };
    },
  ) {
    return req.user;
  }

  @Put('profile')
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated' })
  @UseGuards(JwtAuthGuard)
  updateProfile(
    @Request() req: Request & { user: { id: string } },
    @Body() updateDto: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(req.user.id, updateDto);
  }

  // ==================== PASSWORD RESET ====================

  @Post('forgot-password')
  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: 'Request password reset email' })
  @ApiResponse({ status: 200, description: 'Password reset email sent' })
  @UseGuards(RateLimitGuard)
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto);
  }

  @Post('reset-password')
  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: 'Reset password with token' })
  @ApiResponse({ status: 200, description: 'Password reset successful' })
  @UseGuards(RateLimitGuard)
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordDto);
  }

  @Get('validate-reset-token')
  @Public()
  @ApiOperation({ summary: 'Validate password reset token' })
  @ApiResponse({ status: 200, description: 'Token validation result' })
  async validateResetToken(@Query('token') token: string) {
    return this.authService.validateResetToken(token);
  }
}
