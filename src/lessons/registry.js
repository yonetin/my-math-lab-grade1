import { answerPad } from '../app/answer-pad.js';
import { showPractice, readWhole } from '../app/practice.js';
import { numberRows,addRows,subtractRows,clockRows,shapeRows,lengthRows } from './data.js';

const A='あか', B='あお', SAME='おなじ';
const shapes={circle:'まる',tri:'さんかく',square:'ましかく',rect:'ながしかく',ball:'ボールの かたち',box:'ながい はこの かたち',cube:'ましかくの はこの かたち',cylinder:'つつの かたち'};
const flat=Object.keys(shapes).slice(0,4), solid=Object.keys(shapes).slice(4);
const ns='http://www.w3.org/2000/svg';
function svgNode(name, attrs={}){
  const n=document.createElementNS(ns,name);
  for(const [key,value] of Object.entries(attrs))n.setAttribute(key,value);
  return n;
}
function drawing(host,cls,label,viewBox='0 0 120 120'){
  const s=svgNode('svg',{viewBox,role:'img','aria-label':label,class:cls});
  host.append(s);
  return s;
}
function dots(host,e,groups){
  for(const [n,kind] of groups){
    const row=e('div','count-dots '+kind);
    row.setAttribute('aria-hidden','true');
    for(let i=0;i<n;i++)row.append(e('span','count-dot'));
    host.append(row);
  }
}
const fixed=(answer,prompt,hint,draw,choices,explanation)=>({answer:String(answer),prompt,hint,draw,choices,explanation});
function placeValue(host,e,groups,ones){
  const ten=e('div','ten-groups');
  for(let i=0;i<groups;i++)ten.append(e('span','ten-chip','10'));
  host.append(ten);dots(host,e,[[ones,'']]);
}
const number=( [kind,a,b] )=>{
  if(kind==='count')return fixed(a,'おはじきは なんこ？','ひだりから じゅんに、ゆびで さそう。おなじ おはじきは 2かい かぞえないよ。',(h,e)=>dots(h,e,[[a,'']]),null,a+'こ');
  if(kind==='blocks')return fixed(a*10+b,'ぜんぶで いくつ？','「10」の しるし 1つで おはじき 10こ。10、20、30…と かぞえて、ばらを たそう。',(h,e)=>placeValue(h,e,a,b),null,'10が '+a+'こ、ばらが '+b+'こ');
  const before=kind==='before';
  return fixed(a+(before?-1:1),a+'の '+(before?'ひとつ まえ':'ひとつ あと')+'は？',(before?'この かずの すぐ まえで とまるよ。':'この かずは かぞえず、つぎの かずを 1つ いうよ。'),null,null,before?(a-1)+' → '+a:a+' → '+(a+1));
};
function tenHint(plus,a,b){
  const toTen=plus?10-a:a-10;
  const splits=plus?a<10&&b>=toTen:a>10&&b<10&&b>toTen;
  if(splits){
    const rest=b-toTen;
    const start=plus?a+'から 10まで あと'+toTen+'。':a+'から 10まで もどるには '+toTen+'を ひくよ。';
    const split=(plus?'たす ':'ひく ')+b+'を、'+toTen+'と '+rest+'に わけよう。';
    const step=plus?a+'に '+toTen+'を たして 10。':a+'から '+toTen+'を ひいて 10。';
    const end=rest?'のこりの '+rest+'を '+(plus?'たす':'ひく')+'と？':'もう たす かずは のこって いるかな？';
    return {hint:start+split+step+end,parts:[b,toTen,rest],plus};
  }
  if(a===10)return {hint:plus?'10の まとまりに '+b+'を たそう。':'10から '+b+'を ひこう。10を つくる ペアを おもいだしてね。'};
  if(!plus&&a>10&&b>=10)return {hint:'まず '+a+'から 10を ひこう。つぎに '+b+'の のこりを ひくと？'};
  if(a>10)return {hint:'10は そのまま。'+(plus?(a-10)+'に '+b+'を たそう。':(a-10)+'から '+b+'を ひこう。')+' さいごに 10を あわせてね。'};
  return {hint:plus?'10より すくないね。'+a+'から '+b+'つ かぞえたそう。':a+'から '+b+'つ もどって かぞえよう。'};
}
function tenDiagram(host,e,{parts:[whole,first,rest],plus}){
  const card=e('div','ten-split');
  const tree=e('div','ten-tree');tree.setAttribute('aria-hidden','true');
  tree.append(e('b','ten-whole',whole));
  for(const [n,label] of [[first,plus?'10を つくる':'10まで もどる'],[rest,'のこり']]){
    const branch=e('div','ten-branch');
    branch.append(e('b','',n),e('span','',label));tree.append(branch);
  }
  card.append(tree);host.append(card);return card;
}
const calc=(sign)=>(([a,b],index)=>{
  const plus=sign==='+', guide=tenHint(plus,a,b);
  const output=plus?a+b:a-b;
  const expression=a+' '+sign+' '+b;
  const story=plus?'りんごが '+a+'こ あるよ。'+b+'こ もらうと、ぜんぶで なんこ？':'りんごが '+a+'こ あるよ。'+b+'こ あげると、のこりは なんこ？';
  return {...fixed(output,index%5===4?story:expression+' は いくつ？',guide.hint,index<15 && (!guide.parts||plus) ? (h,e)=>dots(h,e,plus?[[a,'is-red'],[b,'is-blue']]:[[a-b,'is-red'],[b,'is-out']]):null,null,expression+' = '+output),guide};
});
function clockFace(host,hour,minute){
  const s=drawing(host,'grade-clock','はりの ある とけい');
  s.append(svgNode('circle',{cx:60,cy:60,r:55,fill:'#fff',stroke:'#364788','stroke-width':3}));
  const point=(n,r)=>[60+Math.sin(n*Math.PI/6)*r,60-Math.cos(n*Math.PI/6)*r];
  for(let n=1;n<=12;n++){
    const [x,y]=point(n,44);
    const t=svgNode('text',{x,y,'text-anchor':'middle','dominant-baseline':'central',fill:'#242c53','font-size':11,'font-weight':800});t.textContent=n;s.append(t);
  }
  const hand=(n,d,col,w)=>{const [x,y]=point(n,d);return svgNode('line',{x1:60,y1:60,x2:x,y2:y,stroke:col,'stroke-width':w,'stroke-linecap':'round'});};
  s.append(hand(hour+minute/60,23,'#34449d',5),hand(minute/5,34,'#be4478',3.5),svgNode('circle',{cx:60,cy:60,r:3,fill:'#252b54'}));
}
const time=(h,m)=>h+'じ'+(m?' はん':'');
const clock=([h,m,kind],i)=>{
  if(kind==='minute')return fixed('30ふん','ながい はりは なんぷん？','12から 6まで、すうじと すうじの あいだが 6つ。5ふんずつ かぞえると？',host=>clockFace(host,h,m),['0ふん','15ふん','30ふん'],'30ぷんは「はん」');
  const a=time(h,m), opts=[time(h,m?0:30),time(h%12+1,m)];opts.splice(i%3,0,a);
  return fixed(a,'いまは なんじ？',m?'ながい はりが 6なら「はん」。みじかい はりが 2つの すうじの あいだなら、すすむ とちゅう。さっき とおった すうじが「じ」だよ。':'ながい はりが 12なら「はん」は つけないよ。みじかい はりが さす すうじを よもう。',host=>clockFace(host,h,m),opts,a);
};
function shapeFace(host,key,turn){
  const s=drawing(host,'grade-shape','もんだいの かたち');
  const g=svgNode('g',{fill:'#bacaff',stroke:'#374694','stroke-width':4,'stroke-linejoin':'round',transform:turn?'rotate(18 60 60)':'translate(0 0)'});
  s.append(g);
  const poly=points=>svgNode('polygon',{points});
  if(key==='circle'||key==='ball'){
    g.append(svgNode('circle',{cx:60,cy:60,r:36}));
    if(key==='ball')g.append(svgNode('path',{d:'M32 42Q60 67 87 43 M61 25Q85 59 60 96',fill:'none','stroke-width':2}));
  }else if(key==='tri')g.append(poly('60,16 106,97 14,97'));
  else if(key==='square'||key==='rect')g.append(svgNode('rect',{x:key==='square'?26:16,y:key==='square'?26:35,width:key==='square'?68:88,height:key==='square'?68:50}));
  else if(key==='box'||key==='cube'){
    const x=key==='box'?18:25, right=key==='box'?83:71, top=key==='box'?52:42;
    g.append(poly(`${x},${top} ${x+19},${top-20} ${right+19},${top-20} ${right+19},71 ${right},91 ${x},91`),
      svgNode('path',{d:`M ${x} ${top} H ${right} V91 M ${right} ${top} L ${right+19} ${top-20}`,fill:'none'}));
  }else{
    g.append(svgNode('path',{d:'M31 40v44a29 12 0 0 0 58 0V40z'}),svgNode('ellipse',{cx:60,cy:40,rx:29,ry:13,fill:'#d7e1ff'}));
  }
}
const shape=([key,turn,kind],i)=>{
  const draw=h=>shapeFace(h,key,turn);
  if(kind==='corners')return fixed(({tri:3,circle:0,square:4,rect:4})[key],'かどは いくつ？','せんを ゆびで なぞろう。くいっと まがる ところが「かど」。はじめの かどを 2かい かぞえないでね。',draw,null);
  if(kind==='roll')return fixed(key==='ball'?'ころがる':'ころがりにくい','そっと おしたら どうなる？','まるい ところか、たいらな ところか、見てみよう。',draw,['ころがる','ころがりにくい']);
  const keys=flat.includes(key)?flat:solid, opts=keys.slice(i%4).concat(keys.slice(0,i%4)).map(k=>shapes[k]);
  return fixed(shapes[key],'なんの かたち？',flat.includes(key)?'むきではなく、かどの かずを みよう。かどが 4つなら、まわりの せんの ながさも くらべよう。':'まるい ところと たいらな ところを さがそう。はこなら、ながい ところが あるかも みよう。',draw,opts,shapes[key]);
};
const length=([a,b,kind])=>{
 const short=kind==='short', answer=a===b?SAME:(short?a<b:a>b)?A:B;
 return fixed(answer,(short?'みじかい':'ながい')+'のは どれ？','ひだりの はしを そろえよう。'+(short?'みぎの はしが ひだりに あるほうは？':'みぎの はしが みぎに あるほうは？')+' はしが ぴったりなら おなじだよ。',(host,e)=>{
   for(const [n,name,klass] of [[a,A,'is-red'],[b,B,'is-blue']]){
     const row=e('div','length-row');
     row.append(e('span','',name));
     const lane=e('div','length-lane'), line=e('div','length-bar '+klass);
     line.style.width=(n*10)+'%';lane.append(line);row.append(lane);host.append(row);
   }
 },[A,B,SAME],answer);
};
function task(host,p,ui,hooks){
  const {element:e,action}=ui;
  const h=e('h2','',p.prompt);h.tabIndex=-1;host.append(h);
  if(p.draw){const picture=e('div','grade-visual');p.draw(picture,e);host.append(picture);}
  const msg=e('p','feedback');msg.setAttribute('role','status');
  const hintArea=e('div','grade-hint');
  const diagram=p.guide?.parts ? tenDiagram(hintArea,e,p.guide) : null;
  if(diagram)diagram.hidden=true;
  function showHint(){msg.textContent=p.hint;if(diagram)diagram.hidden=false;}
  const hintButton=action('ヒント',showHint,'btn quiet');
  let solved=false;
  const keys=[];
  function check(value){
    if(solved)return;
    if(String(value)!==p.answer){hooks.wrong();showHint();return;}
    solved=true;keys.forEach(k=>k.disabled=true);hintButton.hidden=true;
    if(diagram)diagram.hidden=true;
    msg.classList.add('correct');msg.textContent='せいかい！ '+p.answer;
    hooks.done(p.explanation);
  }
  if(p.choices){
    const controls=e('div','grade-choices');
    for(const value of p.choices){const b=action(value,()=>check(value));keys.push(b);controls.append(b);}
    host.append(controls);
  }else{
    const form=e('form','quiz'), label=e('label','field','こたえ'),input=e('input');
    input.type='text';input.inputMode='numeric';input.autocomplete='off';input.maxLength=3;label.append(input);
    const b=e('button','btn primary','たしかめる'); b.type='submit';keys.push(b);
    const pad=answerPad(e,[[input,'こたえ']],{label:'すうじキー'});
    form.append(label,pad,b);host.append(form);
    form.addEventListener('submit',ev=>{ev.preventDefault();const n=readWhole(input.value);
      if(n===null){msg.textContent='すうじを いれてね。';if(diagram)diagram.hidden=true;return;}check(n);if(solved){input.readOnly=true;pad.hidden=true;}});
  }
  host.append(hintButton,msg,hintArea);
}
const lesson=(id,icon,title,description,goal,example,rows,make)=>({
 id,icon,title,description,goal,problems:rows.map(make),
 mount(root,mode,ui){
   if(mode==='practice'){showPractice(root,this,ui,(host,p,hooks)=>task(host,p,ui,hooks));return;}
   const {element:e,titleBlock,action,link}=ui;
   const card=e('section','panel grade-demo');
   const visual=e('div','grade-visual'), line=e('p','explain',example[0]);line.setAttribute('role','status');
   let phase=0;
   const step=action('うごかして みる',()=>{
     phase++;visual.replaceChildren();example[3](visual,e,phase);
     line.textContent=example[Math.min(phase,2)];
     if(phase===1){step.textContent='つぎを みる';return;}
     step.hidden=true;go.hidden=false;go.focus();
   },'btn primary');
   const go=link('れんしゅうに いく →','#'+id+'/practice','btn primary');go.hidden=true;example[3](visual,e,phase);
   card.append(line,visual,step,go);
   root.append(titleBlock('いっしょに とく',title+'の みほん',goal),card);
 }
});
export const lessons=Object.freeze([
 lesson('numbers','●','かずと すうじ','かぞえたり、10の まとまりを みつけたり。','ひとつずつ かぞえよう。',['おはじきが 10こ と、ばらが 3こ。','10こを ひとまとめにして「10」と かくよ。','10が 1つと、ばらが 3こ。ぜんぶで 13こ！',(h,e,k)=>k===0?dots(h,e,[[10,'is-red'],[3,'is-blue']]):placeValue(h,e,1,3)],numberRows,number),
 lesson('addition','＋','たしざん','あわせると いくつ？ 10も つくろう。','ふたつの まとまりを あわせよう。',['あかが 8こ、あおが 5こ。','8から 10まで あと2。あおの 5こから 2こだけ うつすよ。','10になったね。あおに のこった 3こを たすと、13！',(h,e,k)=>{if(k===1)tenDiagram(h,e,tenHint(true,8,5));else dots(h,e,k===0?[[8,'is-red'],[5,'is-blue']]:[[10,'is-red'],[3,'is-blue']]);}],addRows,calc('+')),
 lesson('subtraction','−','ひきざん','とると いくつ のこる？','とった ぶんを ぬいて かぞえよう。',['12こから 5こ とるよ。10とは いくつ はなれて いるかな？','まず 2こ とると 10。5この うち 2こを とったから、あと 3こ とるよ。','10から あと 3こ とると、7こ！',(h,e,k)=>{if(k===1)tenDiagram(h,e,tenHint(false,12,5));else dots(h,e,k===0?[[10,'is-red'],[2,'is-blue']]:[[7,'is-red'],[3,'is-out']]);}],subtractRows,calc('−')),
 lesson('clock','◷','とけい','はりを みて、なんじか よもう。','ながい はりと みじかい はりを 見くらべよう。',['ながい はりは 12、みじかい はりは 3。いまは 3じ。','ながい はりが 6。みじかい はりは 3と4の あいだ。まだ 4じじゃないから、3じ はん！','みじかい はりが 4に ついたね。ながい はりは 12。いまは 4じ！',(h,e,k)=>clockFace(h,k===2?4:3,k===1?30:0)],clockRows,clock),
 lesson('shapes','△','かたち','まる、さんかく、はこの かたちを みつけよう。','かたちを まわして、かどを 見よう。',['ましかくを よく 見てね。','まわしたよ。いちばん うえの かどから、せんを ゆびで なぞろう。','かどは 4つ。せんの ながさも そのまま。むきが かわっても ましかくだよ！',(h,e,k)=>shapeFace(h,'square',k>0)],shapeRows,shape),
 lesson('length','↔','ながさくらべ','はしを そろえて、ながさを くらべよう。','くらべる ときは、はしを そろえよう。',['あかと あおを くらべよう。','ひだりの はしを おなじ ところに そろえたよ。','みぎの はしを みよう。あおの ほうが とおくまで あるから、あおが ながい！',(h,e,k)=>{const t=e('div',k===0?'offset-lines':'');length([4,7]).draw(t,e);h.append(t);}],lengthRows,length)
]);
