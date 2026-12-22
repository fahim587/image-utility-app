
export const idb = (mode, run) =>
  new Promise((resolve, reject) => {
    const open = indexedDB.open("googiz_media", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("files", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("files", mode);
      const req = run(tx.objectStore("files"));
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });

export const uid = () =>
  `g${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export const isMobileDevice = () =>
  typeof window !== "undefined" &&
  (window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));

export const safeNum = (val, fallback = 0) => {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

export const fmt = (s) => {
  const safe = Math.max(0, Number.isFinite(s) ? s : 0);
  const m = Math.floor(safe / 60);
  const sec = Math.floor(safe % 60);
  const ds = Math.floor((safe % 1) * 10);
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${ds}`;
};

export const fmtTc = (s) => {
  const safe = Math.max(0, Number.isFinite(s) ? s : 0);
  const m = Math.floor(safe / 60);
  const sec = Math.floor(safe % 60);
  const cs = Math.floor((safe % 1) * 100);
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}:${String(
    cs
  ).padStart(2, "0")}`;
};

export const readJson = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
};
