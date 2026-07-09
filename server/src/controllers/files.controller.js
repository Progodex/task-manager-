import * as store from '../services/s3.service.js';

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const uploadFile = wrap(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file provided. Use form field "file".' });
  }
  const saved = await store.uploadFile({
    buffer: req.file.buffer,
    mimetype: req.file.mimetype,
    originalName: req.file.originalname,
  });
  res.status(201).json({ data: saved });
});

export const listFiles = wrap(async (_req, res) => {
  const files = await store.listFiles();
  res.json({ data: files, count: files.length });
});

// Returns a short-lived presigned URL the browser can use to download.
export const getDownloadUrl = wrap(async (req, res) => {
  const key = decodeURIComponent(req.params.key);
  const url = await store.getDownloadUrl(key);
  res.json({ data: { url } });
});

export const deleteFile = wrap(async (req, res) => {
  const key = decodeURIComponent(req.params.key);
  await store.deleteFile(key);
  res.status(204).send();
});
