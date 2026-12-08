import test from 'node:test';
import assert from 'node:assert/strict';
import {validateQuestion,selectQuestions,questionLink} from '../app/src/kyowon/workshop.js';
const rows=[
  {id:'old',category:'needs',content:'업무 요구를 어떻게 확인할까요?',created_at:'2026-12-08T00:00:00Z',reaction_count:4,reply_count:1},
  {id:'new',category:'evaluation',content:'AI 교육 효과를 어떻게 확인할까요?',created_at:'2026-12-09T00:00:00Z',reaction_count:4,reply_count:0},
  {id:'popular',category:'evaluation',content:'현업 적용 경험을 나누고 싶습니다.',created_at:'2026-12-07T00:00:00Z',reaction_count:8,reply_count:2}
];
test('Kyowon sorting keeps every question and uses newest first for reaction ties',()=>{
  assert.deepEqual(selectQuestions(rows).map(item=>item.id),['new','old','popular']);
  assert.deepEqual(selectQuestions(rows,{sort:'popular'}).map(item=>item.id),['popular','new','old']);
  assert.equal(rows[0].id,'old');
});
test('Kyowon search, topic and answered filters compose correctly',()=>{
  assert.deepEqual(selectQuestions(rows,{query:'ai',category:'evaluation'}).map(item=>item.id),['new']);
  assert.deepEqual(selectQuestions(rows,{sort:'answered',category:'evaluation'}).map(item=>item.id),['popular']);
  assert.equal(selectQuestions(rows,{query:'없는 질문'}).length,0);
});
test('Kyowon validates content length and rejects unknown topics',()=>{
  assert(validateQuestion('  짧음  ','needs'));
  assert.equal(validateQuestion('교육 요구는 어떻게 확인할까요?','needs'),'');
  assert(validateQuestion('가'.repeat(3001),'needs'));
  assert(validateQuestion('유효한 질문입니다.','invented'));
  assert.equal(validateQuestion('가'.repeat(3000),'other'),'');
});
test('Kyowon share URL remains on its own entry and clears unrelated query state',()=>{
  assert.equal(questionLink('https://example.com/Board/kyowon.html?host=1#old','abc'),
    'https://example.com/Board/kyowon.html#question-abc');
  assert.equal(questionLink('https://example.com/Board/kyowon.html?host=1#old'),
    'https://example.com/Board/kyowon.html');
});
