import test from "node:test";
import assert from "node:assert/strict";
import {shuffle,selectQuestions,formatTime,scoreQuestions,buildAttemptResult} from "../pro/assets/js/exam-core.mjs";

const pool=Array.from({length:5},(_,i)=>({id:i,options:["A","B"],correctIndex:i%2}));

test("shuffle returns a copy and preserves every item",()=>{
  const source=[1,2,3,4];
  const result=shuffle(source,()=>0.25);
  assert.notEqual(result,source);
  assert.deepEqual([...result].sort(),source);
  assert.deepEqual(source,[1,2,3,4]);
});

test("selectQuestions clamps to pool size and rejects invalid counts",()=>{
  assert.equal(selectQuestions(pool,3,()=>0).length,3);
  assert.equal(selectQuestions(pool,99,()=>0).length,5);
  assert.deepEqual(selectQuestions(pool,0),[]);
  assert.deepEqual(selectQuestions(pool,-1),[]);
});

test("formatTime clamps negative values and formats minutes",()=>{
  assert.equal(formatTime(0),"00:00");
  assert.equal(formatTime(61),"01:01");
  assert.equal(formatTime(-5),"00:00");
});

test("scoreQuestions counts correct, answered and unanswered",()=>{
  const result=scoreQuestions(pool.slice(0,3),{"q-0":0,"q-1":1,"q-2":1});
  assert.deepEqual(result,{correct:2,answered:3,total:3,unanswered:0});
});

test("scoreQuestions does not count invalid option indexes as answered",()=>{
  const result=scoreQuestions(pool.slice(0,2),{"q-0":8,"q-1":"1"});
  assert.deepEqual(result,{correct:0,answered:0,total:2,unanswered:2});
});

test("buildAttemptResult preserves timing and records timeout state",()=>{
  const result=buildAttemptResult({title:"Đề thử",grade:"Lớp 10",topic:"Tế bào",duration:20,startedAt:"2026-12-16T08:00:00.000Z",questions:pool.slice(0,2),answers:{"q-0":0}},true,"2026-12-16T08:20:00.000Z");
  assert.equal(result.score,1);
  assert.equal(result.answered,1);
  assert.equal(result.unanswered,1);
  assert.equal(result.timeout,true);
  assert.equal(result.completedAt,"2026-12-16T08:20:00.000Z");
});
