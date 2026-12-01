import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import FastifyMultipart from '@fastify/multipart';
import fastifyHelmet from '@fastify/helmet';
import fastifyCookie from '@fastify/cookie';
import fastifyCompress from '@fastify/compress';
import { ValidationPipe, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { EnvironmentConfig } from './config/env.config';
import { join } from 'path';
import 'dotenv/config';
import { auth } from './lib/auth';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      logger: true,
      bodyLimit: 50 * 1024 * 1024, // 50MB
      trustProxy: true, // Required for Nginx reverse proxy
    }),
  );

  const configService = app.get(ConfigService);

  // Global logging interceptor
  app.useGlobalInterceptors(new LoggingInterceptor());

  // Type-safe plugin registration workaround for NestJS + Fastify type mismatch
  // NestJS Platform Fastify has its own Fastify types copy, causing type incompatibility
  const helmetPlugin = fastifyHelmet as unknown as Parameters<
    typeof app.register
  >[0];
  await app.register(helmetPlugin, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
      },
    },
  });

  const cookiePlugin = fastifyCookie as unknown as Parameters<
    typeof app.register
  >[0];
  await app.register(cookiePlugin);

  const compressPlugin = fastifyCompress as unknown as Parameters<
    typeof app.register
  >[0];
  await app.register(compressPlugin, {
    threshold: 1024,
  });

  const multipartPlugin = FastifyMultipart as unknown as Parameters<
    typeof app.register
  >[0];
  await app.register(multipartPlugin, {
    limits: {
      fileSize: 5 * 1024 * 1024,
    },
  });

  // Register Better Auth as a Fastify plugin
  const fastifyInstance = app
    .getHttpAdapter()
    .getInstance() as unknown as FastifyInstance;

  const betterAuthPlugin = (fastify: FastifyInstance) => {
    fastify.all(
      '/api/auth/*',
      async (request: FastifyRequest, reply: FastifyReply) => {
        try {
          const betterAuthBaseUrl =
            process.env.BETTER_AUTH_URL ||
            `${request.protocol}://${request.hostname}`;

          const url = new URL(request.url, betterAuthBaseUrl);

          // Debug log for production troubleshooting
          if (process.env.NODE_ENV === 'production') {
            logger.log(
              `Better Auth Request: ${request.method} ${url.toString()}`,
            );
          }

          const webRequest = new Request(url.toString(), {
            method: request.method,
            headers: new Headers(
              Object.entries(request.headers)
                .filter(([, value]) => value !== undefined)
                .map(
                  ([key, value]) => [key, String(value)] as [string, string],
                ),
            ),
            body:
              request.method !== 'GET' && request.method !== 'HEAD'
                ? JSON.stringify(request.body || {})
                : undefined,
          });

          const response = await auth.handler(webRequest);

          // Copy headers from Better Auth response to Fastify reply
          response.headers.forEach((value: string, key: string) => {
            if (key.toLowerCase() === 'set-cookie') {
              // Safer cookie handling for various Node versions
              const setCookieHeaders =
                typeof response.headers.getSetCookie === 'function'
                  ? response.headers.getSetCookie()
                  : response.headers.get('set-cookie');

              if (setCookieHeaders) {
                reply.header(key, setCookieHeaders);
              }
            } else {
              reply.header(key, value);
            }
          });

          reply.status(response.status);

          if (response.status >= 300 && response.status < 400) {
            const location = response.headers.get('location');
            if (location) {
              return reply.redirect(location);
            }
          }

          const text = await response.text();
          return reply.send(text || '');
        } catch (error) {
          // This log is critical for fixing the 502 error
          logger.error('CRITICAL: Better Auth Handler Crash:', {
            message: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
            path: request.url,
          });

          return reply.status(500).send({
            success: false,
            message: 'Authentication internal error',
            error:
              process.env.NODE_ENV === 'production'
                ? 'Internal Server Error'
                : String(error),
          });
        }
      },
    );
  };

  await fastifyInstance.register(betterAuthPlugin, { prefix: '/' });

  app.enableCors({
    origin: (
      configService.get<string>('env.corsOrigin') || 'http://localhost:3000'
    ).split(','),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Request-ID',
      'X-Cache-Bust',
      'x-session-id',
    ],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors) => {
        const extractMessages = (errs: any[]): string[] => {
          const messages: string[] = [];
          for (const err of errs) {
            if (err.constraints) {
              messages.push(...(Object.values(err.constraints) as string[]));
            }
            if (err.children && err.children.length > 0) {
              messages.push(...extractMessages(err.children));
            }
          }
          return messages;
        };
        const errorList = extractMessages(errors);
        const errorMessage = errorList.length > 0
          ? `Validation failed: ${errorList.join(', ')}`
          : 'Validation failed';
        return new BadRequestException(errorMessage);
      },
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  if (process.env.NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Cloth API')
      .setDescription('Enterprise Clothing Management API Documentation')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('auth', 'Authentication endpoints')
      .addTag('employees', 'Employee management')
      .addTag('departments', 'Department management')
      .addTag('designations', 'Designation management')
      .addTag('health', 'Health check')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('/api/docs', app, document);
  }

  app.useStaticAssets({
    root: join(process.cwd(), 'uploads'),
    prefix: '/uploads',
  });

  const envConfig = configService.get<EnvironmentConfig>('env');
  const port = envConfig?.port || 8000;
  const host = envConfig?.host || '0.0.0.0';

  await app.listen(port, host);

  logger.log(`Server running on http://${host}:${port}`);
  if (process.env.NODE_ENV !== 'production') {
    logger.log(`API Docs: http://${host}:${port}/api/docs`);
  }

  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  signals.forEach((signal) => {
    process.on(signal, () => {
      logger.log(`Received ${signal}, shutting down gracefully...`);
      void app
        .close()
        .then(() => {
          process.exit(0);
        })
        .catch((error) => {
          logger.error('Error during shutdown:', error);
          process.exit(1);
        });
    });
  });
}
void bootstrap();
