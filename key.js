// The pairing key sits in this phone's storage in a form scripts can use but never read back.
const db = () => new Promise((ok, no) => { const r = indexedDB.open('bk', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const r = f(d.transaction('k', mode).objectStore('k')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
export const saveKey = k => store('readwrite', s => s.put(k, 'master'));
export const readKey = () => store('readonly', s => s.get('master'));
