import { useState } from 'react';
import { getDownloadUrl } from '../api/files.js';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
}

function extOf(name) {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toUpperCase() : 'FILE';
}

export default function FileRow({ file, onDelete }) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const url = await getDownloadUrl(file.key);
      window.location.href = url; // presigned URL forces a download
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="file">
      <span className="file__ext" aria-hidden="true">{extOf(file.name)}</span>
      <div className="file__meta">
        <span className="file__name" title={file.name}>{file.name}</span>
        <span className="file__sub">
          {formatBytes(file.size)}
          {file.lastModified && ` · ${new Date(file.lastModified).toLocaleDateString()}`}
        </span>
      </div>
      <div className="file__actions">
        <button type="button" className="link" onClick={download} disabled={busy}>
          {busy ? '…' : 'Download'}
        </button>
        <button
          type="button"
          className="link link--danger"
          onClick={() => onDelete(file.key)}
        >
          Delete
        </button>
      </div>
    </li>
  );
}
