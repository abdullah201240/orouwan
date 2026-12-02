import { Logger } from '@nestjs/common';
import { Pool } from 'pg';

const logger = new Logger('SharedPgPool');

const DEFAULT_DB_POOL_MAX = 5;
const DEFAULT_IDLE_TIMEOUT_MS = 10_000;
const DEFAULT_CONNECTION_TIMEOUT_MS = 5_000;

let sharedPool: Pool | null = null;
let sharedPoolMax = DEFAULT_DB_POOL_MAX;

function resolvePoolMax(): number {
  const parsed = Number.parseInt(process.env.DB_POOL_MAX ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_DB_POOL_MAX;
}

export function getSharedPgPoolMax(): number {
  return sharedPool ? sharedPoolMax : resolvePoolMax();
}

export function getSharedPgPool(): Pool {
  if (!sharedPool) {
    sharedPoolMax = resolvePoolMax();
    sharedPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: sharedPoolMax,
      // Allow connections to close when idle so Neon can auto-suspend
      idleTimeoutMillis: DEFAULT_IDLE_TIMEOUT_MS,
      connectionTimeoutMillis: DEFAULT_CONNECTION_TIMEOUT_MS,
    });

    sharedPool.on('error', (err) => {
      logger.error('Unexpected database pool error', err.stack);
    });
  }

  return sharedPool;
}

export async function closeSharedPgPool(): Promise<void> {
  if (!sharedPool) {
    return;
  }

  const poolToClose = sharedPool;
  sharedPool = null;
  await poolToClose.end();
}
