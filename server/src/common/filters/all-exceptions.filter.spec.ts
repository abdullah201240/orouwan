import {
  ArgumentsHost,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  const originalNodeEnv = process.env.NODE_ENV;

  const createMockHost = (url = '/api/test') => {
    const send = jest.fn();
    const code = jest.fn().mockReturnValue({ send });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ code }),
        getRequest: () => ({ url }),
      }),
    } as unknown as ArgumentsHost;

    return { host, code, send };
  };

  beforeEach(() => {
    filter = new AllExceptionsFilter();
  });

  afterEach(() => {
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });

  it('hides raw non-HTTP Error messages in production', () => {
    process.env.NODE_ENV = 'production';
    const { host, code, send } = createMockHost('/orders');

    filter.catch(new Error('SELECT * FROM secret_table failed'), host);

    expect(code).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Internal server error',
        path: '/orders',
      }),
    );
  });

  it('returns raw non-HTTP Error messages outside production', () => {
    process.env.NODE_ENV = 'development';
    const { host, code, send } = createMockHost('/orders');

    filter.catch(new Error('Detailed dev error'), host);

    expect(code).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Detailed dev error',
      }),
    );
  });

  it('preserves explicit HttpException messages in production', () => {
    process.env.NODE_ENV = 'production';
    const { host, code, send } = createMockHost('/products');

    filter.catch(new BadRequestException('Invalid product ID'), host);

    expect(code).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'Invalid product ID',
      }),
    );
  });
});
