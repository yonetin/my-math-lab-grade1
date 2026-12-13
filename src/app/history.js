import { problemCount, readProgress } from './progress.js';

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
  const {element:e,titleBlock,link}=ui;
  const rows=readHistory();
  const titles=new Map(lessons.map(x=>[x.id,x.title]));
  const earned=new Set(lessons.filter(lesson=>{
    const total=problemCount(lesson);
    return rows.some(row=>row.id===lesson.id && row.total===total)
      || readProgress(lesson.id,total).cleared.length===total;
  }).map(lesson=>lesson.id));

  const hero=titleBlock('★ メダル コレクション','できた きろく','ぜんぶ とけた ステージの メダルを あつめよう。');
  hero.classList.add('medal-hero');
  hero.append(e('p','medal-total','メダル '+earned.size+' / '+lessons.length));
  const dopa=e('img','medal-mascot');
  dopa.src=new URL('../shared/dopapyon.svg',import.meta.url).href;
  dopa.alt='';
  hero.append(dopa);
  root.append(hero);

  const gallery=e('section','medal-gallery');
  const galleryTitle=e('h2','', 'メダルの たな');galleryTitle.id='medal-gallery-title';
  gallery.setAttribute('aria-labelledby',galleryTitle.id);
  const shelf=e('ul','medal-shelf');
  for (const [i,lesson] of lessons.entries()) {
    const has=earned.has(lesson.id);
    const card=e('li','medal-card'+(has?' is-earned':''));
    card.dataset.stage=lesson.id;
    const mark=e('span','medal-mark',lesson.icon ?? '★');mark.setAttribute('aria-hidden','true');
    card.append(e('span','medal-stage','STAGE '+String(i+1).padStart(2,'0')), mark,
      e('h3','',lesson.title),e('span','medal-state',has?'ゲット！':'チャレンジ まち'));
    shelf.append(card);
  }
  gallery.append(galleryTitle,shelf);root.append(gallery);

  const timeline=e('section','medal-timeline');
  const heading=e('h2','','れんしゅうの きろく');heading.id='practice-record-title';
  timeline.setAttribute('aria-labelledby',heading.id);timeline.append(heading);
  if (!rows.length) {
    const empty=e('div','medal-empty');
    empty.append(e('p','','まだ れんしゅうの きろくは ないよ。'),link('ステージを えらぶ →','#','btn primary'));
    timeline.append(empty);
  } else {
    const list=e('ul','history-list');
    const format=new Intl.DateTimeFormat('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
    for (const row of rows) {
      const li=e('li','history-entry');
      const star=e('span','history-star','★');star.setAttribute('aria-hidden','true');
      const day=e('time','history-date',format.format(new Date(row.at)));day.dateTime=row.at;
      const copy=e('div','history-entry-copy');
      copy.append(e('strong','',titles.get(row.id) ?? 'さんすうの れんしゅう'),e('span','history-count',row.total+'もん クリア！'));
      li.append(star,copy,day);list.append(li);
    }
    timeline.append(list);
  }
  root.append(timeline);
}
