import FileRow from './FileRow.jsx';

export default function FileList({ files, loading, error, onDelete }) {
  if (loading) return <p className="state state--muted">Loading files…</p>;

  if (error) {
    return (
      <p className="state state--error">
        Couldn’t reach the API: {error}. Is the server running and the bucket set?
      </p>
    );
  }

  if (files.length === 0) {
    return (
      <div className="state state--empty">
        <p className="state__title">No files yet</p>
        <p className="state__hint">Upload something above and it’ll show up here.</p>
      </div>
    );
  }

  return (
    <ul className="file-list">
      {files.map((file) => (
        <FileRow key={file.key} file={file} onDelete={onDelete} />
      ))}
    </ul>
  );
}
