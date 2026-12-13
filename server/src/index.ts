import { createApp } from './app.js';
import { env } from './config/env.js';
import { log } from './lib/logger.js';

if (env.ai.enabled && !env.ai.apiKey) {
  log('warn', 'ai_provider_not_configured', {
    provider: env.ai.provider,
    hint: 'Set AI_API_KEY or use AI_PROVIDER=rules for development mode.',
  });
}

const app = createApp();
const server = app.listen(env.port, () => {
  log('info', 'server_started', {
    port: env.port,
    environment: env.nodeEnv,
    aiMode: env.ai.enabled ? 'ai' : 'rules',
    provider: env.ai.provider,
    aiConfigured: env.ai.configured,
  });
});

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    log('error', 'server_port_in_use', {
      port: env.port,
      hint: `Port ${env.port} is already in use. Stop the other process or set PORT to a free port.`,
    });
  } else if (error.code === 'EACCES') {
    log('error', 'server_port_denied', {
      port: env.port,
      hint: `Permission denied for port ${env.port}. Use a port above 1024 or run with sufficient privileges.`,
    });
  } else {
    log('error', 'server_listen_error', {
      port: env.port,
      errorName: error.name,
      errorCode: error.code,
    });
  }
  process.exit(1);
});

function shutdown(signal: string): void {
  log('info', 'server_shutdown_started', { signal });
  server.close((error) => {
    if (error) {
      log('error', 'server_shutdown_error', { errorName: error.name });
      process.exitCode = 1;
    }
    process.exit();
  });
  setTimeout(() => {
    log('error', 'server_shutdown_forced', { signal });
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  log('error', 'unhandled_rejection', {
    errorName: reason instanceof Error ? reason.name : 'UnknownRejection',
  });
});
process.on('uncaughtException', (error) => {
  log('error', 'uncaught_exception', { errorName: error.name });
  shutdown('uncaughtException');
});
