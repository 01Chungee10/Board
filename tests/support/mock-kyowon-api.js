// Synthetic records for isolated UI checks only. Never bundled into the public entry.
export const configured=true;
const listeners=new Set();
const long='AI가 만든 교육 자료를 검토할 때 출처와 기준을 어떻게 확인하면 좋을까요? '+('긴 질문도 상세 화면에서 빠짐없이 읽을 수 있어야 합니다. '.repeat(18))+'마지막 문장까지 확인했습니다.';
const questions=[
  {id:'mock-1',category:'content',content:long,created_at:'2026-12-09T10:06:00Z',reaction_count:3,reply_count:1,reacted:false},
  {id:'mock-2',category:'evaluation',content:'교육 이후 실제 업무가 달라졌는지 확인할 때 어떤 지표부터 정하면 좋을까요?',created_at:'2026-12-09T10:05:00Z',reaction_count:8,reply_count:0,reacted:false},
  {id:'mock-3',category:'needs',content:'팀장 인터뷰에서 교육으로 해결할 문제와 업무 환경의 문제를 어떻게 구분하나요?',created_at:'2026-12-09T10:04:00Z',reaction_count:8,reply_count:2,reacted:false},
  {id:'mock-4',category:'design',content:'서로 다른 수준의 학습자가 함께 참여할 때 실습 순서를 어떻게 설계하면 좋을까요?',created_at:'2026-12-09T10:03:00Z',reaction_count:2,reply_count:0,reacted:false},
  {id:'mock-5',category:'operations',content:'교육 공지와 반복 문의를 더 편리하게 관리한 경험을 나누고 싶습니다.',created_at:'2026-12-09T10:02:00Z',reaction_count:1,reply_count:0,reacted:false},
  {id:'mock-6',category:'report',content:'다음 기수에서 바꿀 일을 한 페이지 보고서로 정리할 때 무엇을 남기면 좋을까요?',created_at:'2026-12-09T10:01:00Z',reaction_count:0,reply_count:0,reacted:false}
];
const replies=[
  {id:'r1',question_id:'mock-1',content:'화면 검수용으로 만든 모의 답변입니다. 먼저 원문과 주장 사이의 연결을 확인합니다.',author_role:'facilitator',created_at:'2026-12-09T10:10:00Z'},
  {id:'r2',question_id:'mock-3',content:'교육 이후에 수행할 업무를 먼저 구체적으로 물어보면 도움이 되었습니다.',author_role:'participant',created_at:'2026-12-09T10:12:00Z'},
  {id:'r3',question_id:'mock-3',content:'이 문장도 검수 전용 모의 자료입니다.',author_role:'participant',created_at:'2026-12-09T10:13:00Z'}
];
const state={questions,replies,failRead:false,failPost:false,closed:false,calls:[],
  emit(){for(const listener of listeners)listener();}};
window.__kyowonMock=state;
export async function readBoard(){if(state.failRead)throw new Error('Mock disconnected');return {room:{slug:'kyowon-hrd-2026',is_open:!state.closed,title:'모의 검수'},questions:structuredClone(questions)};}
export async function readReplies(id){return structuredClone(replies.filter(reply=>reply.question_id===id));}
export async function addQuestion(content,category){
  if(state.failPost)throw new Error('Mock post rejected');
  const id='mock-new-'+(questions.length+1);state.calls.push({action:'question',content,category});
  questions.unshift({id,category,content,created_at:'2026-12-09T11:00:00Z',reaction_count:0,reply_count:0,reacted:false});return id;
}
export async function addReply(questionId,content){state.calls.push({action:'reply',questionId,content});replies.push({id:'r'+(replies.length+1),question_id:questionId,content,author_role:'participant',created_at:'2026-12-09T11:01:00Z'});questions.find(item=>item.id===questionId).reply_count++;}
export async function toggleReaction(question){const item=questions.find(item=>item.id===question.id);item.reaction_count+=item.reacted?-1:1;item.reacted=!item.reacted;state.calls.push({action:'reaction',id:item.id});}
export function subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);}
