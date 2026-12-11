// Minimal IndexedDB key-value store. Used by the host to survive a refresh
// (IndexedDB rather than localStorage because quizzes carry image blobs).
const DB = 'kwizlekt', STORE = 'kv';
let dbp = null;
function db() {
  dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function run(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const tx = d.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => res(req?.result);
    tx.onerror = () => rej(tx.error);
  });
}
export const get = (k) => run('readonly', (s) => s.get(k));
export const put = (k, v) => run('readwrite', (s) => s.put(v, k));
export const del = (k) => run('readwrite', (s) => s.delete(k));
