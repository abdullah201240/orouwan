import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class BetterAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<
      Request & {
        headers: Record<string, string>;
        user?: { id: string; name: string; email: string };
      }
    >();

    const { auth } = await import('../../lib/auth');
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      throw new UnauthorizedException('Authentication required');
    }

    // Inject verified user into request for downstream use
    request.user = {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
    };

    return true;
  }
}
