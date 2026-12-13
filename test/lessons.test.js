import test from 'node:test';
import assert from 'node:assert/strict';
import { lessons } from '../src/lessons/registry.js';
import { keys } from './fixtures/answers.js';
import { readWhole } from '../src/app/practice.js';

test('6単元150問が独立の正解表と一致し、選択肢の正解が一つだけ',()=>{
  assert.deepEqual(lessons.map(x=>x.id),Object.keys(keys));
  let total=0;
  for(const lesson of lessons){
    assert.equal(lesson.problems.length,25);
    for(const [i,p] of lesson.problems.entries()){
      assert.equal(String(keys[lesson.id][i]),p.answer,lesson.id+' #'+(i+1));
      if(p.choices){
        assert.equal(new Set(p.choices).size,p.choices.length);
        assert.equal(p.choices.filter(x=>x===p.answer).length,1);
      }
      assert.ok(p.hint&&p.prompt);
      total++;
    }
  }
  assert.equal(total,150);
});
test('全角数字は可、文字列や小数は不可',()=>{
  assert.equal(readWhole('１００'),100);
  assert.equal(readWhole('０'),0);
  assert.equal(readWhole('5a'),null);
  assert.equal(readWhole('1.5'),null);
});
