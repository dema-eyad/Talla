// ===== قاعدة بيانات القطع الجديدة (IndexedDB) =====
const DB_NAME = "dressme", STORE = "items";

function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function dbAll() {
  const db = await openDB();
  return new Promise((res, rej) => {
    const q = db.transaction(STORE).objectStore(STORE).getAll();
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}
async function dbPut(item) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, "readwrite");
    t.objectStore(STORE).put(item);
    t.oncomplete = res;
    t.onerror = () => rej(t.error);
  });
}
async function dbDelete(id) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, "readwrite");
    t.objectStore(STORE).delete(id);
    t.oncomplete = res;
    t.onerror = () => rej(t.error);
  });
}

// ===== الأقسام =====
const DEFAULT_SECTIONS = [
  { id: "outing", name: "طشة" },
  { id: "lesson", name: "درس" },
  { id: "school", name: "مدرسة" }
];
function getSections() {
  try {
    const s = JSON.parse(localStorage.getItem("sections"));
    if (Array.isArray(s) && s.length) return s;
  } catch {}
  return DEFAULT_SECTIONS;
}
function saveSections(s) { localStorage.setItem("sections", JSON.stringify(s)); }

// ===== تعديل أقسام قطعة (للقديمة والجديدة) =====
function getOverrides() {
  try { return JSON.parse(localStorage.getItem("overrides")) || {}; } catch { return {}; }
}
function setOverride(id, secs) {
  const o = getOverrides();
  o[id] = secs;
  localStorage.setItem("overrides", JSON.stringify(o));
}

// ===== كل القطع (الأساسية + الجديدة) =====
async function loadItems() {
  const custom = await dbAll();
  const ov = getOverrides();
  return [...ITEMS, ...custom].map(i => ({ ...i, sections: ov[i.id] || i.sections }));
}
// ===== الأنواع (الأساسية + اللي بتضيفيها) =====
function getCustomTypes() {
  try { return JSON.parse(localStorage.getItem("customTypes")) || []; } catch { return []; }
}
function saveCustomTypes(t) { localStorage.setItem("customTypes", JSON.stringify(t)); }
function allTypes() {
  const o = { ...TYPE_NAMES };
  getCustomTypes().forEach(t => { o[t.id] = t.name; });
  return o;
}