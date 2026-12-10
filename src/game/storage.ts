import { type Game } from "./types";
let opened: Promise<IDBDatabase> | undefined;
function database() {
  return (opened ??= new Promise((resolve, reject) => {
    const r = indexedDB.open("gar-christmas-2026", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("sessions");
      r.result.createObjectStore("assets");
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
}
async function read<T>(store: string, key: string) {
  const db = await database();
  return new Promise<T | undefined>((resolve, reject) => {
    const r = db.transaction(store).objectStore(store).get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function write(store: string, key: string, value: unknown) {
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}
export const readGame = (key: string) => read<Game>("sessions", key);
export const saveGame = (key: string, g: Game) => write("sessions", key, g);
type StoredAsset = Blob | { bytes: ArrayBuffer; type: string };
export async function getAsset(key: string) {
  const stored = await read<StoredAsset>("assets", key);
  if (!stored || stored instanceof Blob) return stored;
  return new Blob([stored.bytes], { type: stored.type });
}
export async function saveAsset(file: Blob) {
  const key = crypto.randomUUID();
  try {
    await write("assets", key, file);
  } catch {
    // Some WebKit profiles persist buffers but reject Blob records.
    await write("assets", key, {
      bytes: await file.arrayBuffer(),
      type: file.type,
    });
  }
  return key;
}
export function download(
  name: string,
  data: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
