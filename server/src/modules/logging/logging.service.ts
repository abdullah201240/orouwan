import { Injectable, Logger } from '@nestjs/common';

export interface LogEntry {
  level: 'info' | 'warn' | 'error';
  message: string;
  context?: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class LoggingService {
  private readonly logger = new Logger('AppLogger');

  log(entry: LogEntry) {
    const { level, message, context, timestamp, metadata } = entry;

    const logObject = {
      level,
      message,
      context,
      timestamp: timestamp.toISOString(),
      ...metadata,
    };

    switch (level) {
      case 'info':
        this.logger.log(message, context);
        break;
      case 'warn':
        this.logger.warn(message, context);
        break;
      case 'error':
        this.logger.error(message, context);
        break;
    }
  }

  info(message: string, context?: string, metadata?: Record<string, unknown>) {
    this.log({
      level: 'info',
      message,
      context,
      timestamp: new Date(),
      metadata,
    });
  }

  warn(message: string, context?: string, metadata?: Record<string, unknown>) {
    this.log({
      level: 'warn',
      message,
      context,
      timestamp: new Date(),
      metadata,
    });
  }

  error(message: string, context?: string, metadata?: Record<string, unknown>) {
    this.log({
      level: 'error',
      message,
      context,
      timestamp: new Date(),
      metadata,
    });
  }
}
