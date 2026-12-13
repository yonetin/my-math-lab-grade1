import {test,expect} from '@playwright/test';
import {keys} from '../fixtures/answers.js';

test.describe.configure({mode:'parallel'});
test.use({viewport:{width:375,height:667},isMobile:true,hasTouch:true});
const named=(p,role,name)=>p.getByRole(role,{name,exact:true});
const btn=(p,n)=>named(p,'button',n);
const link=(p,n)=>named(p,'link',n);
const visibleQuestion=(p,i)=>expect(p.getByText('もんだい '+i+' / 25',{exact:true})).toBeVisible();
const perfect=p=>p.getByRole('region',{name:'大正解！'});
async function answer(p,value,correct=true){
  if(typeof value==='number'){
    const field=named(p,'textbox','こたえ');
    await field.fill(String(correct?value:value+1));
    await btn(p,'たしかめる').tap();
  }else{
    // Search exact rather than substring (e.g. '1じ' and '11じ').
    if(correct)await btn(p,value).tap();
    else{
      const others=await p.locator('.grade-choices button').allTextContents();
      const wrong=others.find(x=>x!==value);
      expect(wrong).toBeTruthy();await btn(p,wrong).tap();
    }
  }
}
for(const [id,answers] of Object.entries(keys)){
  test(id+'：見本を操作し、全25問で誤答→ヒント→正解→次へ',async({page:p})=>{
    test.setTimeout(150_000);
    await p.goto('#'+id+'/learn');
    const status=p.getByRole('status');
    const first=await status.innerText();
    await btn(p,'うごかして みる').tap();
    await expect(status).not.toHaveText(first);
    await btn(p,'つぎを みる').tap();
    await link(p,'れんしゅうに いく →').tap();
    for(const [index,key] of answers.entries()){
      await test.step('もんだい '+(index+1),async()=>{
        await visibleQuestion(p,index+1);
        const next=btn(p,index===24?'けっかを みる →':'つぎの もんだいへ →');
        await expect(perfect(p)).toHaveCount(0);
        await expect(next).toHaveCount(0);
        await answer(p,key,false);
        await expect(p.getByRole('status')).not.toBeEmpty();
        await expect(p.getByRole('status')).not.toContainText('せいかい');
        await visibleQuestion(p,index+1);
        await expect(next).toHaveCount(0);
        await expect(perfect(p)).toHaveCount(0);
        await answer(p,key);
        await expect(p.getByRole('status')).toContainText('せいかい！');
        await expect(perfect(p)).toHaveCount(1);
        await expect(perfect(p).getByText('PERFECT!',{exact:true})).toBeVisible();
        await next.tap();
        await expect(perfect(p)).toHaveCount(0);
      });
    }
    await expect(named(p,'heading','25もん クリア！')).toBeVisible();
    await link(p,'できた きろくを みる').tap();
    await expect(p.locator('.history-entry')).toHaveCount(1);
  });
}
test('幅320：15問目だけ選んで解く、続きとクリアが別、旧版の保存とは分離',async({page:p})=>{
  await p.setViewportSize({width:320,height:667});
  await p.goto('#addition');
  await p.evaluate(()=>localStorage.setItem('my-math-lab.progress.v1',JSON.stringify({recent:'addition',units:{addition:{next:25,cleared:[1,2,3]}}})));
  await p.reload();
  await expect(p.getByText('クリア：0/25もん',{exact:true})).toBeVisible();
  await link(p,'もんだいを えらぶ').tap();
  await link(p,'だい15もん まだ').tap();
  await visibleQuestion(p,15);
  await answer(p,15);
  await btn(p,'つぎの もんだいへ →').tap();
  await p.reload();
  await visibleQuestion(p,16);
  await link(p,'もんだいを えらぶ').tap();
  await expect(link(p,'だい15もん クリア！')).toBeVisible();
  await expect(link(p,'だい1もん まだ')).toBeVisible();
  await expect(p.getByText('クリア：1/25もん',{exact:true})).toBeVisible();
  await p.goto('#');
  await expect(link(p,'つづきから：たしざん だい16もん')).toBeVisible();
  expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});
test('効果音は初期オフ、オン設定はリロード後も残り、実際に2音を合成',async({page:p})=>{
  const sound=btn(p,'効果音');
  await p.goto('#');
  await expect(sound).toHaveAttribute('aria-pressed','false');
  await sound.tap();
  await p.reload();
  await expect(sound).toHaveAttribute('aria-pressed','true');
  const peaks=await p.evaluate(async()=>{
    const {scheduleCorrectChime}=await import(new URL('./src/app/sound.js',location.href).href);
    const hz=48000,c=new OfflineAudioContext(1,hz/2,hz);scheduleCorrectChime(c);
    const v=(await c.startRendering()).getChannelData(0);
    return [[.016,.050],[.070,.100],[.25,.49]].map(([a,b])=>v.slice(a*hz,b*hz).reduce((m,x)=>Math.max(m,Math.abs(x)),0));
  });
  expect(peaks[0]).toBeGreaterThan(.02);
  expect(peaks[1]).toBeGreaterThan(.02);
  expect(peaks[2]).toBe(0);
});
