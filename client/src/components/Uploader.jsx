import { useCallback, useRef, useState } from 'react';
import { uploadFile } from '../api/files.js';

export default function Uploader({ onUploaded }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState([]); // [{ name, progress, error }]
  const [error, setError] = useState('');

  const handleFiles = useCallback(
    async (fileList) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;
      setError('');

      // Seed progress rows
      setQueue((q) => [...q, ...files.map((f) => ({ name: f.name, progress: 0 }))]);

      for (const file of files) {
        try {
          await uploadFile(file, (progress) => {
            setQueue((q) =>
              q.map((row) =>
                row.name === file.name && row.error === undefined
                  ? { ...row, progress }
                  : row,
              ),
            );
          });
          setQueue((q) => q.filter((row) => row.name !== file.name));
          onUploaded?.();
        } catch (err) {
          setQueue((q) =>
            q.map((row) =>
              row.name === file.name ? { ...row, error: err.message } : row,
            ),
          );
          setError(err.message);
        }
      }
    },
    [onUploaded],
  );

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  }

  return (
    <section>
      <div
        className={`drop ${dragging ? 'is-dragging' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <div className="drop__ring" aria-hidden="true">↑</div>
        <p className="drop__title">Drop files to upload</p>
        <p className="drop__hint">or click to choose — stored in your S3 bucket</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {queue.length > 0 && (
        <ul className="queue">
          {queue.map((row) => (
            <li key={row.name} className="queue__row">
              <span className="queue__name">{row.name}</span>
              {row.error ? (
                <span className="queue__error">{row.error}</span>
              ) : (
                <span className="queue__bar">
                  <span className="queue__fill" style={{ width: `${row.progress}%` }} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {error && <p className="uploader__error">{error}</p>}
    </section>
  );
}
