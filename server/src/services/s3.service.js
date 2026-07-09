import {
  PutObjectCommand,
  ListObjectsV2Command,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuid } from 'uuid';

import { s3, BUCKET } from '../config/s3.js';

const PREFIX = 'uploads/';
const SEP = '__';

// Strip anything that could break a key or a filesystem.
function safeName(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'file';
}

// We encode the display name into the key so listing doesn't need a
// HeadObject call per file: uploads/<uuid>__<original-name>
function buildKey(originalName) {
  return `${PREFIX}${uuid()}${SEP}${safeName(originalName)}`;
}

function displayName(key) {
  const base = key.slice(PREFIX.length);
  const idx = base.indexOf(SEP);
  return idx === -1 ? base : base.slice(idx + SEP.length);
}

export async function uploadFile({ buffer, mimetype, originalName }) {
  const key = buildKey(originalName);
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimetype || 'application/octet-stream',
      Metadata: { originalname: encodeURIComponent(originalName) },
    }),
  );
  return { key, name: originalName, size: buffer.length, contentType: mimetype };
}

export async function listFiles() {
  const out = await s3.send(
    new ListObjectsV2Command({ Bucket: BUCKET, Prefix: PREFIX, MaxKeys: 1000 }),
  );
  const items = out.Contents || [];
  return items
    .filter((o) => o.Key !== PREFIX)
    .map((o) => ({
      key: o.Key,
      name: displayName(o.Key),
      size: o.Size,
      lastModified: o.LastModified,
    }))
    .sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified));
}

// A presigned URL lets the browser download a private object directly from S3
// for a limited time — the bucket stays private, no public access needed.
export async function getDownloadUrl(key, { expiresIn = 300 } = {}) {
  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${displayName(key)}"`,
  });
  return getSignedUrl(s3, command, { expiresIn });
}

export async function deleteFile(key) {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

export { PREFIX };
