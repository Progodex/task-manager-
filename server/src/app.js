import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

import filesRouter from './routes/files.routes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  const origins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim());

  app.use(cors({ origin: origins }));
  app.use(morgan('dev'));
  // Note: no express.json() before the upload route — multer parses the
  // multipart body. JSON parsing here is only for any future JSON endpoints.
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.use('/api/files', filesRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
