/* Browser-local storage adapter for the calculator's document interface. */
window.smartekStorage = async function () {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('smartek-set-kalkulation', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('documents');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  function transaction(mode, operation) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('documents', mode);
      const request = operation(tx.objectStore('documents'));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Speicherung abgebrochen'));
    });
  }
  return {
    doc(path) {
      return {
        async get() { const value = await transaction('readonly', s => s.get(path)); return {id: path.split('/').pop(), exists: value !== undefined, data: () => value}; },
        async set(value) { await transaction('readwrite', s => s.put(value, path)); },
        async delete() { await transaction('readwrite', s => s.delete(path)); }
      };
    },
    collection(name) {
      return {async get() {
        const docs = await new Promise((resolve, reject) => {
          const result = [], tx = db.transaction('documents', 'readonly');
          const cursor = tx.objectStore('documents').openCursor();
          cursor.onsuccess = () => { const c = cursor.result; if (!c) return; if (typeof c.key === 'string' && c.key.startsWith(name + '/') && !c.key.slice(name.length + 1).includes('/')) { const value = c.value; result.push({id:c.key.slice(name.length + 1), exists:true, data:()=>value}); } c.continue(); };
          tx.oncomplete = () => resolve(result);
          tx.onerror = () => reject(tx.error);
        });
        return {docs};
      }};
    }
  };
};
