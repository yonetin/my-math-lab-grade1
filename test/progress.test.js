import test from 'node:test';
import assert from 'node:assert/strict';
import { readProgress, openProblem, clearProblem, practiceStart, recentUnit } from '../src/app/progress.js';

function memory(initial = {}) {
  const map = new Map(Object.entries(initial));
  return { getItem:key=>map.get(key) ?? null, setItem:(key,value)=>map.set(key,value) };
}
test('開始位置・ユニーククリア・続き・単元ごとの状態は独立',()=>{
  const s=memory();
  assert.equal(practiceStart(readProgress('average',25,s),25),1);
  assert.equal(practiceStart(readProgress('average',25,s),25,'15'),15);
  assert.deepEqual(openProblem('average',25,15,s),{next:15,cleared:[]});
  assert.deepEqual(clearProblem('average',25,15,s),{next:16,cleared:[15]});
  openProblem('average',25,15,s);
  assert.deepEqual(clearProblem('average',25,15,s),{next:16,cleared:[15]});
  assert.deepEqual(readProgress('order',25,s),{next:null,cleared:[]});
  assert.equal(recentUnit(s),'average');
  openProblem('order',25,10,s);
  assert.equal(recentUnit(s),'order');
  assert.equal(practiceStart(readProgress('average',25,s),25,'999'),16);
});
test('最後だけ解いた場合は最初の未クリアへ。全問済みなら続きなし',()=>{
  const s=memory();
  assert.deepEqual(clearProblem('average',3,3,s),{next:1,cleared:[3]});
  assert.deepEqual(clearProblem('average',3,1,s),{next:2,cleared:[1,3]});
  assert.deepEqual(clearProblem('average',3,2,s),{next:3,cleared:[1,2,3]});
  assert.deepEqual(clearProblem('average',3,3,s),{next:null,cleared:[1,2,3]});
});
test('壊れた保存や書き込み不能でも練習・採点は止まらない',()=>{
  const s=memory({'my-math-lab-grade1.progress.v1':'{broken'});
  assert.deepEqual(readProgress('average',25,s),{next:null,cleared:[]});
  const blocked={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
  assert.deepEqual(openProblem('average',25,15,blocked),{next:15,cleared:[]});
  assert.deepEqual(clearProblem('average',25,15,blocked),{next:16,cleared:[15]});
});
