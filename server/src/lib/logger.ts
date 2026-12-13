type LogLevel = 'info' | 'warn' | 'error';

const REDACTED_KEYS = new Set(['input', 'request', 'content', 'prompt', 'apiKey', 'authorization']);

function sanitize(data: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  if (!data) return undefined;
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (REDACTED_KEYS.has(key)) {
      clean[key] = '[redacted]';
    } else if (typeof value === 'string' && value.length > 300) {
      clean[key] = `${value.slice(0, 300)}…`;
    } else {
      clean[key] = value;
    }
  }
  return clean;
}

/**
 * Minimal structured logger. Client request bodies and prompts are never logged.
 */
export function log(level: LogLevel, event: string, data?: Record<string, unknown>): void {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...sanitize(data),
  };
  const line = JSON.stringify(entry);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}
