const key = 'my-math-lab-grade1.progress.v1';
let volatile = null;
const valid = (n, total) => Number.isInteger(n) && n >= 1 && n <= total;
function read(storage) {
  if (storage === undefined && volatile) return volatile;
  try {
    const saved = JSON.parse((storage ?? globalThis.localStorage).getItem(key));
    if (saved && typeof saved.units === 'object' && saved.units && !Array.isArray(saved.units)) return saved;
  } catch { /* Treat unavailable or invalid storage as a new session. */ }
  return { recent: null, units: {} };
}
function unit(saved, id, total) {
  const state = Object.hasOwn(saved.units,id) ? saved.units[id] : null;
  return {
    next: valid(state?.next, total) ? state.next : null,
    cleared: Array.isArray(state?.cleared) ? [...new Set(state.cleared.filter(n=>valid(n,total)))].sort((a,b)=>a-b) : []
  };
}
export const readProgress = (id, total, storage) => unit(read(storage),id,total);
export const recentUnit = storage => read(storage).recent;
export function practiceStart(state, total, requested) {
  const explicit = typeof requested === 'string' && /^[1-9]\d*$/.test(requested) ? Number(requested) : null;
  return valid(explicit,total) ? explicit : state.next ?? 1;
}
function change(id,total,n,correct,storage) {
  const saved = read(storage);
  const state = unit(saved,id,total);
  if (!valid(n,total)) return state;
  if (correct && !state.cleared.includes(n)) state.cleared.push(n);
  state.cleared.sort((a,b)=>a-b);
  state.next = !correct ? n : n < total ? n+1 : null;
  if (correct && n === total) {
    for (let candidate=1; candidate<=total; candidate++) {
      if (!state.cleared.includes(candidate)) { state.next=candidate; break; }
    }
  }
  const updated = { recent:id, units:{...saved.units,[id]:state} };
  try {
    (storage ?? globalThis.localStorage).setItem(key,JSON.stringify(updated));
    if (storage === undefined) volatile = null;
  } catch {
    if (storage === undefined) volatile = updated;
  }
  return state;
}
export const openProblem = (id,total,n,storage) => change(id,total,n,false,storage);
export const clearProblem = (id,total,n,storage) => change(id,total,n,true,storage);
export const problemCount = lesson => (lesson.problems ?? lesson.exercises).length;
export const clearLabel = (count,total) => 'クリア：'+count+'/'+total+'もん';
export const ranks = ['ウォームアップ','きほん','れんしゅう','もういっぽ','チャレンジ'];
