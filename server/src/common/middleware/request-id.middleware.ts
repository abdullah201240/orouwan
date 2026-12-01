import { Injectable, NestMiddleware } from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: FastifyRequest, res: FastifyReply, next: () => void) {
    const requestId = req.headers['x-request-id'] as string | undefined;
    req.id = requestId || uuidv4();

    // Fastify compatible header setting
    if (res.raw && !res.raw.headersSent) {
      res.raw.setHeader('X-Request-ID', req.id);
    }
    next();
  }
}

declare module 'fastify' {
  interface FastifyRequest {
    id: string;
  }
}
