const KEYS = {
  bioProActivity: "array",
  bioProStudentProfile: "object",
  bioProStudyPlan: "array",
  bioProWeeklyTarget: "number",
  bioTeacherAssignments: "array",
  bioTeacherCustomQuestions: "array",
  bioTeacherQuestionMetadata: "object",
  bioTeacherAnswerResults: "array",
  bioTeacherStudentRoster: "array"
};
const MAX_BYTES = 5 * 1024 * 1024;
const APP = "hoc-vui-sinh-hoc-pro";

function storageAvailable() {
  return typeof localStorage !== "undefined";
}
function validValue(key, value) {
  const type = KEYS[key];
  if (!type) return false;
  if (type === "array") return Array.isArray(value);
  if (type === "object") return value !== null && typeof value === "object" && !Array.isArray(value);
  if (type === "number") return Number.isInteger(value) && value >= 30 && value <= 1200;
  return false;
}
function byteLength(value) {
  return new TextEncoder().encode(value).length;
}

export function createLocalBackup() {
  if (!storageAvailable()) return { ok: false, error: "Trình duyệt không hỗ trợ lưu trữ cục bộ." };
  const data = {};
  try {
    for (const key of Object.keys(KEYS)) {
      const raw = localStorage.getItem(key);
      if (raw === null) continue;
      const value = JSON.parse(raw);
      if (validValue(key, value)) data[key] = value;
    }
    const backup = { app: APP, version: 1, exportedAt: new Date().toISOString(), data };
    const json = JSON.stringify(backup, null, 2);
    if (byteLength(json) > MAX_BYTES) return { ok: false, error: "Dữ liệu sao lưu vượt quá giới hạn 5 MB." };
    return { ok: true, json, keys: Object.keys(data).length };
  } catch {
    return { ok: false, error: "Không thể đọc dữ liệu trình duyệt để sao lưu." };
  }
}

export function restoreLocalBackup(json) {
  if (!storageAvailable()) return { ok: false, error: "Trình duyệt không hỗ trợ lưu trữ cục bộ." };
  if (typeof json !== "string" || byteLength(json) > MAX_BYTES) return { ok: false, error: "Tệp sao lưu không hợp lệ hoặc vượt quá 5 MB." };
  let backup;
  try { backup = JSON.parse(json); } catch { return { ok: false, error: "Tệp không phải JSON hợp lệ." }; }
  if (!backup || backup.app !== APP || backup.version !== 1 || !backup.data || typeof backup.data !== "object" || Array.isArray(backup.data)) {
    return { ok: false, error: "Tệp không đúng định dạng sao lưu Học Vui Sinh Học PRO." };
  }
  const entries = Object.entries(backup.data);
  if (entries.some(([key, value]) => !validValue(key, value))) {
    return { ok: false, error: "Tệp chứa trường dữ liệu không được hỗ trợ hoặc sai kiểu." };
  }
  const previous = {};
  try {
    for (const key of Object.keys(KEYS)) previous[key] = localStorage.getItem(key);
    for (const key of Object.keys(KEYS)) localStorage.removeItem(key);
    for (const [key, value] of entries) localStorage.setItem(key, JSON.stringify(value));
    return { ok: true, keys: entries.length };
  } catch {
    try {
      for (const key of Object.keys(KEYS)) {
        if (previous[key] === null || previous[key] === undefined) localStorage.removeItem(key);
        else localStorage.setItem(key, previous[key]);
      }
    } catch { /* best-effort rollback when browser storage is full */ }
    return { ok: false, error: "Không thể khôi phục dữ liệu. Dữ liệu cũ đã được giữ lại nếu trình duyệt cho phép." };
  }
}
