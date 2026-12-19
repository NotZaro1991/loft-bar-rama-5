/**
 * Browser IndexedDB media store for LOFT BAR RAMA 5.
 * Persists user-uploaded images and videos locally without hitting localStorage's
 * 5MB cap or storing base64 blobs inside Firestore documents.
 */

const DB_NAME = 'loftbar_rama5_media_v1';
const DB_VERSION = 1;
const STORE_NAME = 'media_blobs';

export const LOCAL_MEDIA_PREFIX = 'local-media://';

export interface StoredMediaRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  fileName: string;
  createdAt: number;
}

const objectUrlCache = new Map<string, string>();

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open media DB'));
  });
}

/**
 * Compresses an uploaded image file cleanly via canvas (max 1400px longest side)
 * so uploads stay fast, crisp, and lightweight.
 */
async function optimizeImageBlob(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const tempUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(tempUrl);
      const maxDim = 1400;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          resolve(blob ?? file);
        },
        file.type === 'image/png' ? 'image/png' : 'image/jpeg',
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      resolve(file);
    };
    img.src = tempUrl;
  });
}

/**
 * Saves an image or video File into IndexedDB and returns a compact
 * `local-media://<id>` URI (under 40 chars, safe for Firestore & localStorage).
 */
export async function saveLocalMediaFile(file: File): Promise<{
  uri: string;
  objectUrl: string;
}> {
  const id = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const processedBlob = file.type.startsWith('image/') ? await optimizeImageBlob(file) : file;

  const record: StoredMediaRecord = {
    id,
    blob: processedBlob,
    mimeType: processedBlob.type || file.type || 'application/octet-stream',
    fileName: file.name,
    createdAt: Date.now(),
  };

  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save media'));
    });
  } catch {
    // Fallback cleanly to in-memory object URL if IndexedDB is blocked
  }

  const uri = `${LOCAL_MEDIA_PREFIX}${id}`;
  const objectUrl = URL.createObjectURL(processedBlob);
  objectUrlCache.set(uri, objectUrl);
  return { uri, objectUrl };
}

/**
 * Resolves a `local-media://<id>` URI into a displayable browser Object URL.
 * Non-local URLs are returned as-is.
 */
export async function resolveMediaUri(uri: string | null | undefined): Promise<string | null> {
  if (!uri) return null;
  if (!uri.startsWith(LOCAL_MEDIA_PREFIX)) return uri;

  const cached = objectUrlCache.get(uri);
  if (cached) return cached;

  const id = uri.slice(LOCAL_MEDIA_PREFIX.length);
  try {
    const db = await openMediaDb();
    const record = await new Promise<StoredMediaRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as StoredMediaRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!record?.blob) return null;
    const objectUrl = URL.createObjectURL(record.blob);
    objectUrlCache.set(uri, objectUrl);
    return objectUrl;
  } catch {
    return null;
  }
}

export async function deleteLocalMediaUri(uri: string): Promise<void> {
  if (!uri.startsWith(LOCAL_MEDIA_PREFIX)) return;
  const cached = objectUrlCache.get(uri);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(uri);
  }
  const id = uri.slice(LOCAL_MEDIA_PREFIX.length);
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore cleanup failure
  }
}
