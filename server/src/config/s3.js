import { S3Client } from '@aws-sdk/client-s3';

export const REGION = process.env.AWS_REGION || 'us-east-1';
export const BUCKET = process.env.S3_BUCKET;

if (!BUCKET) {
  console.warn('[s3] S3_BUCKET is not set. Set it in .env before uploading.');
}

// When AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY are present (local dev),
// the SDK uses them. On EC2 with an attached IAM role, leave them blank and
// the SDK picks up temporary role credentials automatically.
const explicitCreds =
  process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
    ? {
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      }
    : {};

export const s3 = new S3Client({ region: REGION, ...explicitCreds });
