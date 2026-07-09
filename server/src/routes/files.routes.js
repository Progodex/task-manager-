import { Router } from 'express';
import { upload } from '../middleware/upload.js';
import {
  uploadFile,
  listFiles,
  getDownloadUrl,
  deleteFile,
} from '../controllers/files.controller.js';

const router = Router();

// The ':key' params are S3 keys like "uploads/uuid__name.png" and contain a
// slash, so the client URL-encodes them and the controller decodes.
router.get('/', listFiles);
router.post('/', upload.single('file'), uploadFile);
router.get('/:key/url', getDownloadUrl);
router.delete('/:key', deleteFile);

export default router;
