import { IS_DEV } from '@/config/env'

export const logger = {
  log: (...args: unknown[]) => {
    if (IS_DEV) console.log('[LOG]', ...args)
  },
  warn: (...args: unknown[]) => {
    if (IS_DEV) console.warn('[WARN]', ...args)
  },
  error: (...args: unknown[]) => console.error('[ERROR]', ...args),
}
