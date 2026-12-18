const STORAGE_KEY = "bioProActivity";
const MAX_ITEMS = 50;

function readItems() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function recordActivity(activity) {
  if (!activity || !Number.isFinite(Number(activity.total)) || Number(activity.total) <= 0) return false;
  const total = Math.max(0, Math.round(Number(activity.total)));
  const score = Math.min(total, Math.max(0, Math.round(Number(activity.score) || 0)));
  const item = {
    id: `ACT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    type: String(activity.type || "game").slice(0, 20),
    title: String(activity.title || "Hoạt động học tập").slice(0, 120),
    grade: String(activity.grade || "").slice(0, 30),
    score,
    total,
    percent: Math.round(score / total * 100),
    completedAt: activity.completedAt || new Date().toISOString()
  };
  try {
    const items = [item, ...readItems()].slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function getProgressSummary() {
  const items = readItems();
  const attempts = items.length;
  const average = attempts
    ? Math.round(items.reduce((sum, item) => sum + (Number(item.percent) || 0), 0) / attempts)
    : 0;
  return {
    attempts,
    average,
    items,
    recent: items.slice(0, 4),
    storageKey: STORAGE_KEY
  };
}
