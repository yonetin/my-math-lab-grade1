import { playCorrectChime } from '../app/sound.js';

const mascotUrl=new URL('./dopapyon.svg',import.meta.url).href;
const confetti=[
  [-115,-62,-100,'#ff7ac4'],[-89,-102,125,'#fff477'],[-62,-79,-155,'#80fce4'],
  [-32,-103,135,'#ffad64'],[14,-105,-90,'#a0ec70'],[54,-97,170,'#ff81c7'],
  [89,-75,-140,'#fff477'],[120,-36,130,'#7ce6ff'],[98,47,140,'#bc9bff'],
  [63,59,-140,'#ffac4d'],[6,42,120,'#82f0c3'],[-49,44,110,'#ff7ac4'],
  [-88,52,-120,'#abafff'],[-126,7,-140,'#fff477'],
];

export function celebrateCorrect(host,element,formula){
  const banner=element('section','average-victory');
  banner.setAttribute('aria-label','大正解！');
  const ribbon=element('p','average-victory__ribbon','PERFECT!');
  const burst=element('div','average-victory__burst');
  burst.setAttribute('aria-hidden','true');
  const mascot=element('img','average-victory__mascot');
  mascot.src=mascotUrl;mascot.alt='';mascot.width=300;mascot.height=250;
  const paper=element('div','average-victory__confetti');
  for(const [x,y,turn,color] of confetti){
    const piece=element('i');
    piece.style.setProperty('--dx',x+'px');piece.style.setProperty('--dy',y+'px');
    piece.style.setProperty('--turn',turn+'deg');piece.style.setProperty('--paper',color);
    paper.append(piece);
  }
  burst.append(paper,mascot);
  banner.append(ribbon,burst);
  if(formula)banner.append(element('p','formula average-victory__formula',formula));
  host.append(banner);
  playCorrectChime();
}
