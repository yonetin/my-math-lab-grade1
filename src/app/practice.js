import { saveHistory } from './history.js';
import { clearLabel, clearProblem, openProblem } from './progress.js';
import { celebrateCorrect } from '../shared/celebrate.js';

export const readWhole = input => {
  const s = String(input ?? '').trim().replace(/[０-９]/g,c=>String(c.charCodeAt(0)-0xff10));
  return /^\d{1,4}$/.test(s) ? Number(s) : null;
};

export const readDecimal = input => {
  const s = String(input ?? '').trim().replace(/[０-９]/g,c=>String(c.charCodeAt(0)-0xff10)).replaceAll('．','.');
  return /^\d{1,4}(?:\.\d{1,2})?$/.test(s) ? Number(s) : null;
};

// Shared by number/step-based lessons and the two-answer 鶴亀算 practice.
export function practiceRun(id,total,start) {
  let index=(start ?? 1)-1, attempts=0, first=0, saved=false;
  return {
    get index(){return index;},
    get last(){return index===total-1;},
    enter(){return openProblem(id,total,index+1).cleared.length;},
    clear(firstTry){
      attempts++;
      if(firstTry)first++;
      const count=clearProblem(id,total,index+1).cleared.length;
      if(attempts===total)saved=saveHistory(id,total,first);
      return count;
    },
    advance(){index++;},
    restart(){index=0;attempts=0;first=0;saved=false;},
    result(panel,ui,again){
      const {element:e,action,link}=ui;
      const complete=attempts===total;
      const h=e('h2','',attempts+'もん クリア！'); h.tabIndex=-1;
      panel.replaceChildren(h,e('p','','こんかい といた '+attempts+'もんのうち、はじめの こたえで せいかいしたのは '+first+'もん。'));
      if(complete)panel.append(e('p','',saved?'この がめんを また ひらくと、きろくが のこってるよ。':'きろくを のこせなかったよ。'));
      panel.append(link('できた きろくを みる','#history','btn'),
        action('1もんめから とく',again,'btn'));
      h.focus();
    }
  };
}

export function showPractice(root, lesson, ui, renderProblem) {
  const {element:e,titleBlock,action,meter}=ui;
  const total=lesson.problems.length;
  root.append(titleBlock('じぶんで チャレンジ',lesson.title+'の れんしゅう',total+'もんに チャレンジ！ まちがえても、やりなおせるよ。'));
  const panel=e('section','panel'); root.append(panel);
  const run=practiceRun(lesson.id,total,ui.start);
  function show(focus=false) {
    const count=e('p','study-count',clearLabel(run.enter(),total));
    const host=e('div','practice-body');
    const foot=e('div','controls');
    let mistake=false, solved=false;
    panel.replaceChildren(meter(run.index+1,total,'もんだい'),count,host,foot);
    renderProblem(host,lesson.problems[run.index],{
      wrong(){if(!solved)mistake=true;},
      done(formula){
        if(solved)return;
        solved=true;
        count.textContent=clearLabel(run.clear(!mistake),total);
        celebrateCorrect(host,e,formula);
        const next=action(run.last?'けっかを みる →':'つぎの もんだいへ →',()=>{
          if(!run.last){run.advance();show(true);return;}
          run.result(panel,ui,()=>{run.restart();show(true);});
        },'btn primary');
        foot.append(next);next.focus();
      }
    });
    if(focus){const h=host.querySelector('h2');if(h){h.tabIndex=-1;h.focus();}}
  }
  show();
}

export function numberAnswer(host,ui,label,expected,feedback,hooks,{decimal=false}={}) {
  const {element:e}=ui;
  const form=e('form','quiz'), l=e('label','field',label), input=e('input');
  input.type='text'; input.inputMode=decimal?'decimal':'numeric'; input.maxLength=decimal?7:4; input.autocomplete='off';
  l.append(input);
  const submit=e('button','btn primary','答えをたしかめる'); submit.type='submit';
  const msg=e('p','feedback');msg.setAttribute('role','status');
  form.append(l,submit,msg);host.append(form);
  form.addEventListener('submit',ev=>{
    ev.preventDefault();
    const n=(decimal?readDecimal:readWhole)(input.value);
    if(n===null){msg.textContent='数字を入れてね。';return;}
    if(n!==expected){msg.textContent=feedback;hooks.wrong();return;}
    msg.classList.add('correct');msg.textContent='ぴったり！ '+expected;
    input.readOnly=true;submit.disabled=true;hooks.done();
  });
}
