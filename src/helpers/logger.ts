import pino from 'pino';

const REDACT_PATHS = [
  'password',
  'passwordHash',
  'totpSecret',
  'token',
  'tokenHash',
  'authorization',
  'cookie',
  '*.password',
  '*.token',
  '*.secret',
];

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  redact: {
    paths: REDACT_PATHS,
    censor: '[REDACTED]',
  },
  base: {
    service: 'sbdma-icms',
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});
