const BASE = `${import.meta.env.VITE_API_URL || ''}/api/files`;

async function json(res) {
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return body;
}

export async function listFiles() {
  const body = await json(await fetch(BASE));
  return body.data;
}

// Uses XMLHttpRequest (not fetch) because it reports upload progress,
// which fetch still can't do for request bodies.
export function uploadFile(file, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', BASE);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      let body = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        body = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body.data);
      else reject(new Error(body.error || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(form);
  });
}

export async function getDownloadUrl(key) {
  const body = await json(await fetch(`${BASE}/${encodeURIComponent(key)}/url`));
  return body.data.url;
}

export async function deleteFile(key) {
  await json(await fetch(`${BASE}/${encodeURIComponent(key)}`, { method: 'DELETE' }));
}
