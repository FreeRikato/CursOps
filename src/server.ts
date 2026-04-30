import type { Server } from 'node:http';
import { pathToFileURL } from 'node:url';
import { app } from '@src/app';

// Keep server configuration explicit and environment-driven so the app behaves
// predictably across local dev, CI, and production deployments.
const parsePort = (raw: string | undefined): number => {
  const port = Number(raw ?? '3000');

  if (!Number.isFinite(port) || port <= 0) {
    throw new Error(`Invalid PORT "${raw ?? ''}". Set PORT to a positive number.`);
  }

  return port;
};

// Exporting a starter function allows other entrypoints (tests, workers, etc.)
// to bring up the server programmatically without importing side effects.
export const startServer = (options?: { port?: number }): Server => {
  const port = options?.port ?? parsePort(process.env.PORT);

  const server = app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`Server listening on http://localhost:${port}`);
  });

  // Graceful shutdown helps avoid dropping in-flight requests on deploy/stop.
  const shutdown = (signal: string) => {
    // eslint-disable-next-line no-console
    console.log(`Received ${signal}; shutting down...`);

    server.close((err?: Error) => {
      if (err) {
        // eslint-disable-next-line no-console
        console.error('Failed to close server cleanly:', err);
        process.exitCode = 1;
        return;
      }

      process.exitCode = 0;
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
};

// Auto-start only when this module is the program entrypoint (ESM-safe check).
const isMain = (): boolean => {
  const argv1 = process.argv[1];
  if (!argv1) return false;
  return import.meta.url === pathToFileURL(argv1).href;
};

if (isMain()) {
  startServer();
}
