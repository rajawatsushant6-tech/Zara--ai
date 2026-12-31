// IndexedDB: data sirf isi phone ke browser mein rehta hai
const db = new Promise((resolve, reject) => {
  const req = indexedDB.open('zara', 1);
  req.onupgradeneeded = () => {
    req.result.createObjectStore('messages', { autoIncrement: true });
    req.result.createObjectStore('settings');
  };
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

async function run(store, mode, action) {
  const tx = (await db).transaction(store, mode);
  const req = action(tx.objectStore(store));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const addMessage = m => run('messages', 'readwrite', s => s.add(m));
export const getMessages = () => run('messages', 'readonly', s => s.getAll());
export const clearMessages = () => run('messages', 'readwrite', s => s.clear());
export const getSettings = async () =>
  ({ userName: '', backendUrl: '', lang: 'hi-IN', voiceName: '', autoSpeak: true,
    ...await run('settings', 'readonly', s => s.get('main')) });
export const saveSettings = v => run('settings', 'readwrite', s => s.put(v, 'main'));
