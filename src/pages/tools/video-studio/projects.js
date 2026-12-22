import { STORAGE_KEY } from "./constants.js";
import { idb, readJson } from "./utils.js";

export const INDEX_KEY = "googiz_projects";

let keepFull = false;
export const getKeepFull = () => keepFull;
export const setKeepFull = (v) => { keepFull = v; };

export const draftKeyOf = (id) => (id === "default" ? STORAGE_KEY : `${STORAGE_KEY}_${id}`);

export const markKeyOf = (id) => (id === "default" ? "googiz_markers" : `googiz_markers_${id}`);

export const readIndex = () => readJson(INDEX_KEY, { current: "default", ids: ["default"] });

const ownerOf = (row) => (String(row.id).includes(":") ? String(row.id).split(":")[0] : "default");

export const assetIdOf = (row) => String(row.id).split(":").pop();

export const projectRows = async (pid) =>
  (await idb("readonly", (st) => st.getAll())).filter((row) => ownerOf(row) === pid);

export const putMedia = (pid, assetId, file) => idb("readwrite", (st) => st.put({ id: `${pid}:${assetId}`, file }));

export const dropMedia = async (pid, assetId) => {
  for (const row of await projectRows(pid))
    if (!assetId || assetIdOf(row) === assetId) await idb("readwrite", (st) => st.delete(row.id));
};

const BACKUP_MAGIC = "GOOGIZ1\n";

export async function makeBackup(pid, name) {
  const rows = await projectRows(pid);
  const header = {
    name,
    draft: localStorage.getItem(draftKeyOf(pid)),
    markers: localStorage.getItem(markKeyOf(pid)),
    files: rows.map((r) => ({ id: assetIdOf(r), name: r.file.name, type: r.file.type, size: r.file.size })),
  };
  const head = new TextEncoder().encode(JSON.stringify(header));
  const length = new Uint8Array(new Uint32Array([head.length]).buffer);
  return new Blob([BACKUP_MAGIC, length, head, ...rows.map((r) => r.file)], { type: "application/octet-stream" });
}

export async function readBackup(file) {
  const magic = BACKUP_MAGIC.length;
  const start = new Uint8Array(await file.slice(0, magic + 4).arrayBuffer());
  if (new TextDecoder().decode(start.slice(0, magic)) !== BACKUP_MAGIC) throw new Error("This is not a GOOGIZ backup file");
  const headLength = new DataView(start.buffer).getUint32(magic, true);
  if (headLength > 5_000_000) throw new Error("The backup file is damaged");
  const header = JSON.parse(await file.slice(magic + 4, magic + 4 + headLength).text());
  let at = magic + 4 + headLength;
  const files = header.files.map((f) => {
    const blob = file.slice(at, at + f.size, f.type);
    at += f.size;
    return { ...f, file: new File([blob], f.name, { type: f.type }) };
  });
  if (at > file.size) throw new Error("The backup file is incomplete");
  return { ...header, files };
}
