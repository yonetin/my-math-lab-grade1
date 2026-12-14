// The keypad only edits the answer field. Existing submit handlers own validation.
export function answerPad(e, fields, {decimal=false, label='数字キー'}={}) {
  const panel=e('div','answer-pad');
  panel.setAttribute('role','group');
  panel.setAttribute('aria-label',label);
  let active=fields[0][0];
  const multiple=fields.length>1;
  const target=multiple?e('p','answer-pad-target'):null;
  function select(input){
    active=input;
    if(!multiple)return;
    for(const [field,name] of fields){
      field.classList.toggle('answer-pad-active',field===input);
      if(field===input)target.textContent='入力先：'+name;
    }
  }
  if(target)panel.append(target);
  const grid=e('div','answer-pad-keys');
  panel.append(grid);
  for(const [field] of fields){
    field.inputMode='none';
    field.addEventListener('focus',()=>select(field));
    field.addEventListener('click',()=>select(field));
  }
  select(active);
  function edit(key){
    const input=active;
    if(input.readOnly||input.disabled)return;
    const value=input.value;
    let start=input.selectionStart??value.length, end=input.selectionEnd??start;
    const erase=key==='⌫';
    let insert=erase?'':key;
    if(erase&&start===end){if(start===0)return;start--;}
    if(key==='.'&&value==='')insert='0.';
    const changed=value.slice(0,start)+insert+value.slice(end);
    if(!erase){
      if(input.maxLength>=0&&changed.length>input.maxLength)return;
      const normalized=changed.replace(/[０-９]/g,c=>String(c.charCodeAt(0)-0xff10)).replaceAll('．','.');
      const valid=decimal?/^\d{1,4}(?:\.\d{0,2})?$/:/^\d+$/;
      if(!valid.test(normalized))return;
    }
    input.setRangeText(insert,start,end,'end');
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  const keys=['1','2','3','⌫','4','5','6',...(decimal?['.']:[]),'7','8','9','0'];
  for(const key of keys){
    const b=e('button','answer-pad-key'+(!decimal&&key==='7'?' answer-pad-row-start':key==='⌫'||key==='.'?' answer-pad-action':''),key==='⌫'?'⌫':key);
    b.type='button';
    if(key==='⌫')b.setAttribute('aria-label','1文字けす');
    if(key==='.')b.setAttribute('aria-label','小数点');
    b.addEventListener('click',()=>edit(key));
    grid.append(b);
  }
  return panel;
}
