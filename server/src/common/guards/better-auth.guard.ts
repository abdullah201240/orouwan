import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';

@Injectable()
export class BetterAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<
      Request & {
        cookies?: Record<string, string>;
        headers: Record<string, string>;
        user?: { id: string; name: string; email: string };
      }
    >();

    // Resolve token from cookie or Authorization header
    const cookieToken =
      request.cookies?.['better-auth.session_token'] ||
      request.cookies?.['__Secure-better-auth.session_token'];

    const authHeader = request.headers['authorization'];
    const bearerToken = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : undefined;

    const rawToken = cookieToken || bearerToken;

    if (!rawToken) {
      throw new UnauthorizedException('Authentication required');
    }

    // Better Auth stores the token as "<id>.<secret>" — the full string is
    // hashed and stored in the DB. The lookup uses the raw token value.
    const session = await this.prisma.session.findUnique({
      where: { token: rawToken },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!session) {
      throw new UnauthorizedException('Session not found');
    }

    if (session.expiresAt < new Date()) {
      throw new UnauthorizedException('Session expired');
    }

    // Inject user into request for downstream use
    request.user = {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
    };

    return true;
  }
}
