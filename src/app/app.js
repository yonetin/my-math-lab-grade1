import { historyView } from './history.js';
import { clearLabel, practiceStart, problemCount, ranks, readProgress, recentUnit } from './progress.js';

export function element(tag, className, content) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (content !== undefined) el.textContent = content;
  return el;
}
export function link(text, href, className = '') {
  const a = element('a', className, text);
  a.href = href;
  return a;
}
export function action(text, fn, className = 'btn') {
  const b = element('button', className, text);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
}
export function titleBlock(kicker, heading, description) {
  const section = element('section', 'hero');
  const h = element('h1', '', heading);
  section.append(element('p', 'kicker', kicker), h, element('p', 'lead', description));
  return section;
}
export function meter(current, total, name = 'ステップ') {
  const box = element('div', 'meter');
  box.setAttribute('aria-label', name + ' ' + current + ' / ' + total);
  box.append(element('span', '', name + ' ' + current + ' / ' + total));
  if (total > 10) {
    const bar = element('progress','practice-progress');
    bar.max = total; bar.value = current;
    bar.setAttribute('aria-label','もんだいの ばしょ');
    box.append(bar);
    if(name==='もんだい'&&total===25){
      box.append(element('span','difficulty',ranks[Math.min(4,Math.floor((current-1)/5))]));
    }
    return box;
  }
  for (let n = 1; n <= total; n++) {
    const pip = element('span', n <= current ? 'pip on' : 'pip');
    pip.setAttribute('aria-hidden', 'true');
    box.append(pip);
  }
  return box;
}
export function makeApp(root, lessons) {
  const routes = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const stages = new Map(lessons.map((lesson,i)=>[lesson.id,String(i+1).padStart(2,'0')]));
  const symbols={};
  const stageNo=id=>'STAGE '+stages.get(id);
  let rendered = false;
  return {
    render(path = '') {
      root.replaceChildren();
      const [id, mode, requested] = path.split('/');
      const lesson = routes.get(id);
      if (id === 'history') {
        root.append(link('← ステージへ', '#', 'back'));
        historyView(root, lessons, {element,titleBlock,link});
      } else if (!lesson) {
        const lobby=titleBlock('MATH LAB / さんすうラボ 1ねん', 'さんすうの ステージをえらぼう！', 'みほんで うごかして、もんだいに チャレンジ！');
        lobby.classList.add('lobby');
        lobby.querySelector('h1').replaceChildren(element('span','','さんすうの ステージを'),element('span','','えらぼう！'));
        const mark=element('span','lobby-mark','✦');mark.setAttribute('aria-hidden','true');
        const facts=element('div','lobby-meta');
        facts.append(element('span','','ぜんぶで '+lessons.length+' ステージ'),element('span','','それぞれ 25もん'));
        lobby.append(mark,facts);
        const heading=element('div','world-title');
        heading.append(element('h2','','どこから遊ぶ？'),element('span','','STAGE SELECT'));
        root.append(lobby);
        const recent = routes.get(recentUnit());
        if (recent) {
          const state=readProgress(recent.id,problemCount(recent));
          if (state.next !== null) {
            const resume=element('section','study-resume');
            const title='つづきから：'+recent.title+' だい'+state.next+'もん';
            resume.append(link(title,'#'+recent.id+'/practice','btn primary'),
              element('p','study-count',clearLabel(state.cleared.length,problemCount(recent))));
            root.append(resume);
          }
        }
        root.append(heading);
        const grid = element('section', 'lesson-grid');
        grid.setAttribute('aria-label', '単元一覧');
        for (const entry of lessons) {
          const card = link('', '#' + entry.id, 'lesson-card');
          card.dataset.stage=entry.id;
          const art = element('span', 'lesson-icon', symbols[entry.id] ?? entry.icon ?? '✦');
          art.setAttribute('aria-hidden', 'true');
          const copy = element('div');
          copy.append(element('p', 'kicker', stageNo(entry.id)), element('h2', '', entry.title), element('p', '', entry.description));
          const total=problemCount(entry);
          const progress=readProgress(entry.id,total);
          const count=progress.cleared.length;
          const state=count===total?'クリア！':count||progress.next!==null?'チャレンジちゅう':'まだ';
          copy.append(element('p','study-count',state+' · '+clearLabel(count,total)));
          const arrow = element('span', 'arrow', '→'); arrow.setAttribute('aria-hidden', 'true');
          card.append(art, copy, arrow);
          grid.append(card);
        }
        root.append(grid);
      } else if (mode === 'questions') {
        const total=problemCount(lesson);
        const state=readProgress(id,total);
        const list=element('nav','question-picker');
        list.setAttribute('aria-label','もんだいの いちらん');
        for (let start=1;start<=total;start+=5) {
          const end=Math.min(start+4,total);
          const group=element('section','panel question-group');
          group.append(element('h2','',ranks[(start-1)/5]+'（'+start+'〜'+end+'もん）'));
          const cells=element('div','question-grid');
          for (let n=start;n<=end;n++) {
            const cleared=state.cleared.includes(n);
            const cell=link('', '#'+id+'/practice/'+n, 'btn question-cell');
            cell.setAttribute('aria-label','だい'+n+'もん '+(cleared?'クリア！':'まだ'));
            if(cleared)cell.classList.add('is-cleared');
            cell.append(element('span','',n),element('span','question-tick',cleared?'✓':''));
            cells.append(cell);
          }
          group.append(cells);
          list.append(group);
        }
        root.append(link('← ステージの はじめへ','#'+id,'back'),
          titleBlock(stageNo(id),lesson.title+'の もんだいを えらぶ','すきな もんだいから はじめよう。✓ は クリアした しるし。'),
          element('p','study-count',clearLabel(state.cleared.length,total)),list);
      } else if (mode === 'learn' || mode === 'practice') {
        root.append(link('← ステージの はじめへ', '#' + lesson.id, 'back'));
        let start=1;
        if(mode==='practice') {
          const total=problemCount(lesson);
          start=practiceStart(readProgress(id,total),total,requested);
          if(requested!==undefined && window.location.hash==='#'+path) {
            window.history.replaceState(window.history.state,'','#'+id+'/practice');
          }
          root.append(link('もんだいを えらぶ','#'+id+'/questions','practice-picker-link'));
        }
        lesson.mount(root, mode, { element, action, link, titleBlock, meter, start });
      } else {
        root.append(link('← ステージへ', '#', 'back'),titleBlock(stageNo(id), lesson.title, lesson.goal));
        const grid = element('nav', 'mode-grid');
        grid.setAttribute('aria-label', '学び方');
        const total=problemCount(lesson);
        const state=readProgress(id,total);
        const start=state.next ?? 1;
        grid.append(link('いっしょに とく →','#'+id+'/learn','btn'),
          link(state.next!==null?'だい'+start+'もんの つづきから →':'だい1もんから チャレンジ →','#'+id+'/practice','btn primary'),
          link('もんだいを えらぶ','#'+id+'/questions','btn'));
        root.append(element('p','study-count',clearLabel(state.cleared.length,total)),grid,
          element('p','panel stage-follow','はじめてなら「いっしょに とく」。すきな もんだいからでも いいよ。'));
      }
      if (rendered) {
        const h = root.querySelector('h1');
        if (h) { h.tabIndex = -1; h.focus(); }
      }
      rendered = true;
    }
  };
}
