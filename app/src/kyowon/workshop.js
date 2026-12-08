export const ROOM_SLUG = 'kyowon-hrd-2026';
export const CATEGORIES = [
  ['trend','교육동향'],['needs','교육요구분석'],['design','교육과정설계'],
  ['content','교육자료제작'],['operations','교육운영'],['evaluation','교육결과분석'],
  ['report','결과보고'],['other','함께 나눌 질문']
];
export const categoryLabel = id => CATEGORIES.find(item=>item[0]===id)?.[1] || '함께 나눌 질문';
export function validateQuestion(content,category) {
  const length=Array.from(content.trim()).length;
  if(length<4)return '질문을 4자 이상 적어 주세요.';
  if(length>3000)return '질문은 3,000자까지 작성할 수 있습니다.';
  if(!CATEGORIES.some(item=>item[0]===category))return '질문 주제를 선택해 주세요.';
  return '';
}
export function selectQuestions(items,{query='',category='all',sort='newest'}={}) {
  const needle=query.trim().normalize('NFKC').toLocaleLowerCase('ko-KR');
  return items.filter(item=>
    (category==='all'||item.category===category)&&
    (sort!=='answered'||Number(item.reply_count)>0)&&
    (!needle||(item.content+' '+categoryLabel(item.category)).normalize('NFKC').toLocaleLowerCase('ko-KR').includes(needle))
  ).sort((a,b)=>(sort==='popular'?(Number(b.reaction_count)||0)-(Number(a.reaction_count)||0):0)||
    new Date(b.created_at)-new Date(a.created_at)||String(a.id).localeCompare(String(b.id)));
}
export function questionLink(base,id) {
  const url=new URL(base);url.search='';url.hash=id?'question-'+id:'';return url.href;
}
