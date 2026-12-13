const key = 'my-math-lab-grade1.practice.v1';
export function readHistory(storage) {
  try {
    const x = JSON.parse((storage ?? globalThis.localStorage).getItem(key) ?? '[]');
    return Array.isArray(x) ? x.filter(r => r && typeof r.id === 'string' && Number.isFinite(Date.parse(r.at))
      && Number.isInteger(r.total) && r.total > 0 && Number.isInteger(r.firstTry) && r.firstTry >= 0 && r.firstTry <= r.total).slice(0,50) : [];
  } catch { return []; }
}
export function saveHistory(id, total, firstTry, storage, at = new Date()) {
  try {
    const s = storage ?? globalThis.localStorage;
    const entry = { id, total, firstTry, at: at.toISOString() };
    s.setItem(key, JSON.stringify([entry, ...readHistory(s)].slice(0,50)));
    return true;
  } catch { return false; }
}
export function historyView(root, lessons, ui) {
  const {element:e,titleBlock}=ui;
  root.append(titleBlock('マイノート','できた きろく','さいごまで といた れんしゅうの きろくだよ。'));
  const list=e('ul','history-list');
  const titles=new Map(lessons.map(x=>[x.id,x.title]));
  const format=new Intl.DateTimeFormat('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  for (const row of readHistory()) {
    const li=e('li','history-entry');
    li.append(e('strong','',titles.get(row.id) ?? '算数の練習'),e('span','',row.total+'もんクリア ／ はじめから せいかい '+row.firstTry+'問'),e('span','history-date',format.format(new Date(row.at))));
    list.append(li);
  }
  root.append(list.children.length ? list : e('p','panel','まだ きろくは ないよ。さいごまで といてみよう。'));
}
