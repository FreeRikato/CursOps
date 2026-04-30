import express, { type Express, type Request, type Response } from 'express';

// Exporting a pre-configured Express app makes it easy to reuse in tests,
// serverless adapters, or alternate entrypoints without binding a port here.
export const app: Express = express();

// Parse JSON bodies up front so routes can safely read req.body.
app.use(express.json({ limit: '1mb' }));

// A simple health endpoint used by load balancers and deploy platforms.
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ ok: true });
});

// Provide a tiny default route so "it works" is visible immediately.
app.get('/', (_req: Request, res: Response) => {
  res.status(200).type('text/plain').send('Hello from Express + TypeScript');
});
