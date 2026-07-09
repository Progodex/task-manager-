import multer from 'multer';
import { MAX_MB } from './upload.js';

export function notFound(req, res) {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars -- Express needs the 4-arg signature
export function errorHandler(err, req, res, _next) {
  // File too large / unexpected field, etc.
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: `File too large. Max ${MAX_MB} MB.` });
    }
    return res.status(400).json({ error: err.message });
  }

  // Common S3 problems → clearer messages
  if (err.name === 'NoSuchKey') {
    return res.status(404).json({ error: 'File not found.' });
  }
  if (err.name === 'CredentialsProviderError' || err.name === 'AccessDenied') {
    console.error('[s3] credential/permission error', err);
    return res.status(500).json({ error: 'Storage is not configured correctly.' });
  }

  const status = err.status || 500;
  if (status >= 500) console.error('[error]', err);
  res.status(status).json({ error: err.message || 'Internal server error.' });
}
