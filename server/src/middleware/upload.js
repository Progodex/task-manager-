import multer from 'multer';

const maxMb = Number(process.env.MAX_FILE_MB) || 25;

// memoryStorage keeps the file in a Buffer so we can hand it straight to S3
// without writing to the EC2 disk first.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxMb * 1024 * 1024 },
});

export const MAX_MB = maxMb;
