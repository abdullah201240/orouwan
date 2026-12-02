import {
  closeSharedPgPool,
  getSharedPgPool,
  getSharedPgPoolMax,
} from './pg-pool';

const mockOn = jest.fn();
const mockEnd = jest.fn().mockResolvedValue(undefined);
const mockPoolInstances: Array<{ config: Record<string, unknown> }> = [];

jest.mock('pg', () => ({
  Pool: jest.fn().mockImplementation((config: Record<string, unknown>) => {
    const instance = { config, on: mockOn, end: mockEnd };
    mockPoolInstances.push(instance);
    return instance;
  }),
}));

describe('pg-pool singleton', () => {
  const originalEnv = process.env;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPoolInstances.length = 0;
    process.env = { ...originalEnv };
    delete process.env.DB_POOL_MAX;
    await closeSharedPgPool();
  });

  afterAll(async () => {
    await closeSharedPgPool();
    process.env = originalEnv;
  });

  it('returns the same Pool instance across repeated calls', () => {
    const first = getSharedPgPool();
    const second = getSharedPgPool();

    expect(first).toBe(second);
    expect(mockPoolInstances).toHaveLength(1);
    expect(mockOn).toHaveBeenCalledWith('error', expect.any(Function));
  });

  it('respects DB_POOL_MAX and falls back to 5 when unset or invalid', async () => {
    expect(getSharedPgPoolMax()).toBe(5);
    getSharedPgPool();
    expect(mockPoolInstances[0].config.max).toBe(5);

    await closeSharedPgPool();
    process.env.DB_POOL_MAX = '12';
    getSharedPgPool();
    expect(getSharedPgPoolMax()).toBe(12);
    expect(mockPoolInstances[1].config.max).toBe(12);

    await closeSharedPgPool();
    process.env.DB_POOL_MAX = 'not-a-number';
    expect(getSharedPgPoolMax()).toBe(5);
  });

  it('closes the pool and clears the singleton in closeSharedPgPool()', async () => {
    const first = getSharedPgPool();
    await closeSharedPgPool();
    expect(mockEnd).toHaveBeenCalledTimes(1);

    // Second close is a safe no-op
    await closeSharedPgPool();
    expect(mockEnd).toHaveBeenCalledTimes(1);

    const next = getSharedPgPool();
    expect(next).not.toBe(first);
  });
});
