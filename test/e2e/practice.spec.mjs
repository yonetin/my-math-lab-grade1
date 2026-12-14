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
// Hand-checked parts for each problem whose calculation makes or crosses 10.
const tens={
  addition:{
    8:[7,7,0],9:[4,4,0],10:[3,3,0],11:[3,2,1],12:[3,1,2],13:[6,3,3],
    14:[6,2,4],15:[6,1,5],16:[8,3,5],17:[8,2,6],18:[8,1,7],19:[9,1,8],20:[9,2,7],
  },
  subtraction:{
    11:[2,1,1],12:[3,2,1],13:[5,3,2],14:[6,4,2],15:[7,5,2],
    16:[8,6,2],17:[9,7,2],18:[9,8,1],19:[8,4,4],20:[9,3,6],
  },
};
const split=p=>p.locator('.ten-split');
const demoCue={
  numbers:'10こを ひとまとめ',
  addition:'8から 10まで あと2',
  subtraction:'まず 2こ とると 10',
  clock:'まだ 4じじゃない',
  shapes:'せんを ゆびで なぞろう',
  length:'ひだりの はしを おなじ ところ',
};
const practiceCue={
  numbers:[11,'「10」の しるし 1つで おはじき 10こ'],
  addition:[11,'たす 3を、2と 1に わけよう'],
  subtraction:[13,'ひく 5を、3と 2に わけよう'],
  clock:[11,'さっき とおった すうじが「じ」'],
  shapes:[9,'くいっと まがる ところが「かど」'],
  length:[5,'はしが ぴったりなら おなじ'],
};
for(const [id,answers] of Object.entries(keys)){
  test(id+'：見本を操作し、全25問で誤答→ヒント→正解→次へ',async({page:p})=>{
    test.setTimeout(150_000);
    await p.goto('#'+id+'/learn');
    const status=p.getByRole('status');
    const first=await status.innerText();
    await btn(p,'うごかして みる').tap();
    await expect(status).not.toHaveText(first);
    await expect(status).toContainText(demoCue[id]);
    await btn(p,'つぎを みる').tap();
    await link(p,'れんしゅうに いく →').tap();
    for(const [index,key] of answers.entries()){
      await test.step('もんだい '+(index+1),async()=>{
        await visibleQuestion(p,index+1);
        const next=btn(p,index===24?'けっかを みる →':'つぎの もんだいへ →');
        await expect(perfect(p)).toHaveCount(0);
        await expect(next).toHaveCount(0);
        await expect(split(p)).toBeHidden();
        await answer(p,key,false);
        const parts=tens[id]?.[index+1];
        if(parts){
          await expect(split(p)).toBeVisible();
          await expect(split(p).locator('.ten-tree b')).toHaveText(parts.map(String));
          await expect(p.getByRole('status')).toContainText(id==='addition'?'10まで あと':'10まで もどる');
        }else await expect(split(p)).toBeHidden();
        await expect(p.getByRole('status')).not.toBeEmpty();
        if(index+1===practiceCue[id][0])await expect(p.getByRole('status')).toContainText(practiceCue[id][1]);
        await expect(p.getByRole('status')).not.toContainText('せいかい');
        await visibleQuestion(p,index+1);
        await expect(next).toHaveCount(0);
        await expect(perfect(p)).toHaveCount(0);
        await answer(p,key);
        await expect(p.getByRole('status')).toContainText('せいかい！');
        await expect(split(p)).toBeHidden();
        await expect(perfect(p)).toHaveCount(1);
        await expect(perfect(p).getByText('PERFECT!',{exact:true})).toBeVisible();
        await next.tap();
        await expect(perfect(p)).toHaveCount(0);
      });
    }
    await expect(named(p,'heading','25もん クリア！')).toBeVisible();
    await expect(p.locator('main')).not.toContainText(/はじめの こたえ|はじめから せいかい/);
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

test('幅320：ヒントから10の作り方を見られ、入力エラーや正解で図が消える',async({page:p})=>{
  await p.setViewportSize({width:320,height:667});
  await p.goto('#addition/practice/11');
  await visibleQuestion(p,11);
  await btn(p,'ヒント').tap();
  await expect(p.getByRole('status')).toHaveText('8から 10まで あと2。たす 3を、2と 1に わけよう。8に 2を たして 10。のこりの 1を たすと？');
  await expect(split(p).locator('.ten-tree b')).toHaveText(['3','2','1']);
  expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await btn(p,'たしかめる').tap();
  await expect(split(p)).toBeHidden();
  await p.goto('#subtraction/learn');
  await btn(p,'うごかして みる').tap();
  await expect(p.getByRole('status')).toContainText('まず 2こ とると 10');
  await expect(split(p).locator('.ten-tree b')).toHaveText(['5','2','3']);
});

test('メダル棚：旧形式の記録を維持し、同じ単元はメダル1つ・記録はすべて表示',async({page:p})=>{
  await p.setViewportSize({width:320,height:667});
  await p.goto('#history');
  await expect(p.getByText('メダル 0 / 6',{exact:true})).toBeVisible();
  await expect(p.getByText('まだ れんしゅうの きろくは ないよ。',{exact:true})).toBeVisible();
  const old=[
    {id:'shapes',total:25,firstTry:7,at:'2024-01-04T10:15:00Z'},
    {id:'clock',total:25,firstTry:11,at:'2024-01-03T10:15:00Z'},
    {id:'addition',total:25,firstTry:4,at:'2024-01-02T10:15:00Z'},
    {id:'addition',total:25,firstTry:6,at:'2024-01-01T10:15:00Z'},
  ];
  await p.evaluate(rows=>localStorage.setItem('my-math-lab-grade1.practice.v1',JSON.stringify(rows)),old);
  await p.reload();
  await expect(p.getByText('メダル 3 / 6',{exact:true})).toBeVisible();
  const medals=p.locator('.medal-card.is-earned h3');
  await expect(medals).toHaveText(['たしざん','とけい','かたち']);
  await expect(p.locator('.medal-card:not(.is-earned)')).toHaveCount(3);
  await expect(p.locator('.history-entry strong')).toHaveText(['かたち','とけい','たしざん','たしざん']);
  await expect(p.locator('.history-entry time').first()).toHaveAttribute('datetime',old[0].at);
  await expect(p.locator('main')).not.toContainText(/せいかい|7問|11問|4問|6問/);
  await expect(p.locator('.medal-hero img')).toBeVisible();
  await expect.poll(()=>p.locator('.medal-hero img').evaluate(i=>i.naturalWidth)).toBeGreaterThan(0);
  expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('my-math-lab-grade1.practice.v1')))).toEqual(old);
});

test('数字キーで誤答の訂正と2桁入力、次問の値をリセットできる',async({page:p})=>{
  await p.setViewportSize({width:320,height:667});
  await p.goto('#addition/practice/11');
  const group=named(p,'group','すうじキー');
  const key=k=>group.getByRole('button',{name:k,exact:true});
  const input=named(p,'textbox','こたえ');
  await expect(input).toHaveAttribute('inputmode','none');
  await expect(key('小数点')).toHaveCount(0);
  const one=await key('1').boundingBox(), seven=await key('7').boundingBox(), erase=await key('1文字けす').boundingBox();
  expect(one.height).toBeGreaterThanOrEqual(44);
  expect(one.width).toBeGreaterThanOrEqual(44);
  expect(erase.y).toBeCloseTo(one.y,0);
  expect(seven.x).toBeCloseTo(one.x,0);
  expect((await group.boundingBox()).height).toBeLessThan(150);
  expect((await btn(p,'ヒント').boundingBox()).y).toBeGreaterThan((await btn(p,'たしかめる').boundingBox()).y);
  await key('1').tap();await key('2').tap();
  await expect(input).toHaveValue('12');
  await btn(p,'たしかめる').tap();
  await visibleQuestion(p,11);
  await expect(group).toBeVisible();
  await key('1文字けす').tap();await key('1').tap();
  await expect(input).toHaveValue('11');
  await btn(p,'たしかめる').tap();
  await expect(group).toBeHidden();
  await btn(p,'つぎの もんだいへ →').tap();
  await visibleQuestion(p,12);
  await expect(input).toHaveValue('');
  await expect(group).toBeVisible();
  expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await p.goto('#clock/practice/1');
  await expect(group).toHaveCount(0);
});
