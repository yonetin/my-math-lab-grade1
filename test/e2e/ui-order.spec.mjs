import {expect,test} from '@playwright/test';

const below=async(upper,lower)=>{
  const [a,b]=await Promise.all([upper.boundingBox(),lower.boundingBox()]);
  expect(a).not.toBeNull();
  expect(b).not.toBeNull();
  expect(b.y).toBeGreaterThanOrEqual(a.y+a.height-0.5);
};

test.use({isMobile:true,hasTouch:true});

const cases=[["addition",11,"ヒント","たしかめる","10まで あと"],["subtraction",13,"ヒント","たしかめる","10まで もどる"]];

for(const width of [320,375]) test('幅'+width+'：確認ボタン→ヒントボタン→押した後だけ説明が下に出る',async({page:p})=>{
  await p.setViewportSize({width,height:667});
    for(const [unit,n,hintText,confirmText,cue] of cases){
      await test.step(unit+' '+n,async()=>{
        await p.goto('#'+unit+'/practice/'+n);
        const card=p.locator('.practice-body');
        const hint=card.getByRole('button',{name:hintText,exact:true});
        const confirm=card.getByRole('button',{name:confirmText,exact:true});
        const note=card.locator(':scope > p.feedback');
        await expect(hint).toBeVisible();
        await expect(note).toBeEmpty();
        await below(confirm,hint);
        const confirmHandle=await confirm.elementHandle();
        expect(await hint.evaluate((h,c)=>Boolean(c.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING),confirmHandle)).toBe(true);
        await confirmHandle.dispose();
        await hint.tap();
        await expect(note).toBeVisible();
        await expect(note).toContainText(cue);
        await below(hint,note);
        expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
        await p.goto('#'+unit+'/practice/'+(n+1));
        await expect(card.locator(':scope > p.feedback')).toBeEmpty();
      });
    }
});
