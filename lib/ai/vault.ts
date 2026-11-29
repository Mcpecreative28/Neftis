const DB_NAME = "neftis-local-vault";
const STORE = "vault";
const RECORD_ID = "ai-connections";

type VaultRecord = { id: string; key: CryptoKey; iv: ArrayBuffer; data: ArrayBuffer };

function openVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readRecord(db: IDBDatabase): Promise<VaultRecord | undefined> {
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, "readonly").objectStore(STORE).get(RECORD_ID);
    request.onsuccess = () => resolve(request.result as VaultRecord | undefined);
    request.onerror = () => reject(request.error);
  });
}

function writeRecord(db: IDBDatabase, record: VaultRecord | null): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, "readwrite");
    const store = transaction.objectStore(STORE);
    if (record) store.put(record); else store.delete(RECORD_ID);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function saveAIConnections(value: unknown): Promise<void> {
  if (!("indexedDB" in window) || !("crypto" in window) || !crypto.subtle) throw new Error("Penyimpanan terenkripsi tidak tersedia di browser ini.");
  const db = await openVault();
  try {
    const previous = await readRecord(db);
    const key = previous?.key ?? await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify(value));
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
    await writeRecord(db, { id: RECORD_ID, key, iv: iv.buffer, data: encrypted });
  } finally { db.close(); }
}

export async function loadAIConnections<T>(): Promise<T | null> {
  if (!("indexedDB" in window) || !("crypto" in window) || !crypto.subtle) return null;
  const db = await openVault();
  try {
    const record = await readRecord(db);
    if (!record) return null;
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: record.iv }, record.key, record.data);
    return JSON.parse(new TextDecoder().decode(plain)) as T;
  } catch {
    return null;
  } finally { db.close(); }
}

export async function clearAIConnections(): Promise<void> {
  if (!("indexedDB" in window)) return;
  const db = await openVault();
  try { await writeRecord(db, null); } finally { db.close(); }
}
