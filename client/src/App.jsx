import { useCallback, useEffect, useState } from 'react';
import * as api from './api/files.js';
import Uploader from './components/Uploader.jsx';
import FileList from './components/FileList.jsx';

export default function App() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setFiles(await api.listFiles());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = useCallback(async (key) => {
    const snapshot = files;
    setFiles((prev) => prev.filter((f) => f.key !== key));
    try {
      await api.deleteFile(key);
    } catch (err) {
      setError(err.message);
      setFiles(snapshot);
    }
  }, [files]);

  const totalBytes = files.reduce((sum, f) => sum + (f.size || 0), 0);
  const totalMb = (totalBytes / (1024 * 1024)).toFixed(1);

  return (
    <div className="app">
      <header className="masthead">
        <h1 className="masthead__title">Drop</h1>
        <p className="masthead__sub">
          {files.length} file{files.length === 1 ? '' : 's'} · {totalMb} MB in S3
        </p>
      </header>

      <main>
        <Uploader onUploaded={load} />
        <div className="section-label">Your files</div>
        <FileList files={files} loading={loading} error={error} onDelete={handleDelete} />
      </main>
    </div>
  );
}
