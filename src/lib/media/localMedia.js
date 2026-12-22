// 靜態網站沒有伺服器可收檔案，影片存在這台裝置的 IndexedDB，網址寫成 idb:<id>
const DB_NAME = 'triangle-media';
const STORE_NAME = 'files';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run(mode, action) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, mode);
      const request = action(transaction.objectStore(STORE_NAME));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function saveLocalMedia(file) {
  const id = crypto.randomUUID();
  try {
    await run('readwrite', (store) => store.put(file, id));
  } catch {
    throw new Error('瀏覽器空間不足或不允許儲存，影片沒有上傳');
  }
  return `idb:${id}`;
}

export function isLocalMedia(url) {
  return url?.startsWith('idb:') ?? false;
}

export function readLocalMedia(url) {
  return run('readonly', (store) => store.get(url.slice('idb:'.length)));
}
