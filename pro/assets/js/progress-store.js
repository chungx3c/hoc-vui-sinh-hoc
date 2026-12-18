const STORAGE_KEY = "bioProActivity";
const MAX_ITEMS = 50;
const PROFILE_KEY = "bioProStudentProfile";

export function getStudentProfile() {
  try {
    const value = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
    return { name: String(value.name || "").slice(0, 60), grade: /^(Lớp 10|Lớp 11|Lớp 12)$/.test(value.grade) ? value.grade : "Lớp 10", goal: String(value.goal || "Học đều mỗi ngày").slice(0, 100) };
  } catch { return { name: "", grade: "Lớp 10", goal: "Học đều mỗi ngày" }; }
}

export function saveStudentProfile(profile) {
  if (!profile || typeof profile !== "object") return false;
  const value = {
    name: String(profile.name || "").trim().slice(0, 60),
    grade: /^(Lớp 10|Lớp 11|Lớp 12)$/.test(profile.grade) ? profile.grade : "Lớp 10",
    goal: String(profile.goal || "").trim().slice(0, 100)
  };
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(value)); return true; }
  catch { return false; }
}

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
  const rawGrade = String(activity.grade || "").trim().toLocaleLowerCase("vi");
  const gradeMatch = rawGrade.match(/(?:lớp\s*)?(10|11|12)/);
  const grade = gradeMatch ? "Lớp " + gradeMatch[1] : (rawGrade ? String(activity.grade).slice(0, 30) : "Chưa phân loại");
  const item = {
    id: `ACT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    type: String(activity.type || "game").slice(0, 20),
    title: String(activity.title || "Hoạt động học tập").slice(0, 120),
    grade,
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
  const dateKey = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  const dailyStats = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const key = dateKey(date);
    const dayItems = items.filter(item => {
      const completed = new Date(item.completedAt);
      return Number.isFinite(completed.getTime()) && dateKey(completed) === key;
    });
    return { date: key, label: date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }), attempts: dayItems.length, average: dayItems.length ? Math.round(dayItems.reduce((sum, item) => sum + (Number(item.percent) || 0), 0) / dayItems.length) : 0 };
  });
  const badges = [
    { id: "first", icon: "🌱", title: "Khởi động", detail: "Hoàn thành lượt học đầu tiên", unlocked: attempts >= 1 },
    { id: "five", icon: "🔥", title: "Nỗ lực", detail: "Hoàn thành 5 lượt học", unlocked: attempts >= 5 },
    { id: "ten", icon: "🏅", title: "Kiên trì", detail: "Hoàn thành 10 lượt học", unlocked: attempts >= 10 },
    { id: "high-score", icon: "⭐", title: "Điểm sáng", detail: "Đạt trung bình từ 80% qua ít nhất 3 lượt", unlocked: attempts >= 3 && average >= 80 }
  ];
  const lessonStats = Object.values(items.reduce((stats, item) => {
    const title = String(item.title || "Hoạt động học tập").slice(0, 120);
    if (!stats[title]) stats[title] = { title, attempts: 0, score: 0, grade: item.grade || "Chưa phân loại" };
    stats[title].attempts += 1;
    stats[title].score += Number(item.percent) || 0;
    return stats;
  }, {})).map(stat => ({ ...stat, average: Math.round(stat.score / stat.attempts) })).sort((a, b) => b.attempts - a.attempts || b.average - a.average).slice(0, 8);
  const gradeStats = items.reduce((stats, item) => {
    const grade = String(item.grade || "Chưa phân loại");
    if (!stats[grade]) stats[grade] = { attempts: 0, score: 0 };
    stats[grade].attempts += 1;
    stats[grade].score += Number(item.percent) || 0;
    return stats;
  }, {});
  Object.values(gradeStats).forEach(stat => {
    stat.average = Math.round(stat.score / stat.attempts);
    delete stat.score;
  });
  return {
    attempts,
    average,
    items,
    recent: items.slice(0, 4),
    badges,
    unlockedBadges: badges.filter(badge => badge.unlocked).length,
    gradeStats,
    lessonStats,
    dailyStats,
    storageKey: STORAGE_KEY
  };
}
