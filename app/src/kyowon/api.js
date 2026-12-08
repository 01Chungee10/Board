import {createClient} from '@supabase/supabase-js';
import {ROOM_SLUG,validateQuestion} from './workshop.js';
const env=import.meta.env||{};
const url=env.VITE_KYOWON_SUPABASE_URL||env.VITE_SUPABASE_URL;
const key=env.VITE_KYOWON_SUPABASE_PUBLISHABLE_KEY||env.VITE_SUPABASE_PUBLISHABLE_KEY;
const client=url&&key?createClient(url,key,{auth:{storageKey:'kyowon-hrd-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null;
export const configured=Boolean(client);
let participantPromise;
function connection(){if(!client)throw new Error('게시판 연결 설정을 준비하고 있습니다.');return client;}
async function allRows(query,pageSize=200){
  const rows=[];
  for(let from=0;;from+=pageSize){
    const {data,error}=await query().range(from,from+pageSize-1);
    if(error)throw error;
    rows.push(...(data||[]));
    if(!data||data.length<pageSize)return rows;
  }
}
async function participant(){
  const db=connection();
  if(!participantPromise)participantPromise=(async()=>{
    const {data,error}=await db.auth.getSession();if(error)throw error;
    if(data.session)return data.session.user;
    const guest=await db.auth.signInAnonymously();if(guest.error)throw guest.error;
    return guest.data.user;
  })().catch(error=>{participantPromise=null;throw error;});
  return participantPromise;
}
export async function readBoard(){
  const db=connection();
  const {data:room,error}=await db.from('kyowon_hrd_rooms').select('slug,title,is_open').eq('slug',ROOM_SLUG).single();
  if(error)throw error;
  const questions=await allRows(()=>db.from('kyowon_hrd_questions')
    .select('id,category,content,created_at,reaction_count,reply_count')
    .eq('room_slug',ROOM_SLUG).eq('status','open').order('created_at',{ascending:false}).order('id'));
  const {data:auth}=await db.auth.getSession();
  let mine=new Set();
  if(auth.session){
    const rows=await allRows(()=>db.from('kyowon_hrd_reactions').select('question_id')
      .eq('room_slug',ROOM_SLUG).eq('user_id',auth.session.user.id).order('question_id'));
    mine=new Set(rows.map(row=>row.question_id));
  }
  return {room,questions:questions.map(item=>({...item,reacted:mine.has(item.id)}))};
}
export async function addQuestion(content,category){
  const issue=validateQuestion(content,category);if(issue)throw new Error(issue);
  await participant();
  const {data,error}=await client.from('kyowon_hrd_questions')
    .insert({room_slug:ROOM_SLUG,content:content.trim(),category}).select('id').single();
  if(error)throw error;return data.id;
}
export async function toggleReaction(question){
  const user=await participant();
  const request=question.reacted
    ?client.from('kyowon_hrd_reactions').delete().eq('question_id',question.id).eq('user_id',user.id)
    :client.from('kyowon_hrd_reactions').insert({room_slug:ROOM_SLUG,question_id:question.id});
  const {error}=await request;
  if(error&&error.code!=='23505')throw error;
}
export function readReplies(questionId){
  const db=connection();
  return allRows(()=>db.from('kyowon_hrd_replies')
    .select('id,question_id,content,author_role,created_at')
    .eq('room_slug',ROOM_SLUG).eq('question_id',questionId).order('created_at').order('id'));
}
export async function addReply(questionId,content){
  const length=Array.from(content.trim()).length;
  if(length<2||length>2000)throw new Error('답변은 2자부터 2,000자까지 작성할 수 있습니다.');
  await participant();
  const {error}=await client.from('kyowon_hrd_replies')
    .insert({room_slug:ROOM_SLUG,question_id:questionId,content:content.trim()});
  if(error)throw error;
}
export function subscribe(onChange){
  if(!client)return ()=>{};
  const channel=client.channel('kyowon-hrd-board')
    .on('postgres_changes',{event:'*',schema:'public',table:'kyowon_hrd_questions',filter:'room_slug=eq.'+ROOM_SLUG},onChange)
    .on('postgres_changes',{event:'*',schema:'public',table:'kyowon_hrd_replies',filter:'room_slug=eq.'+ROOM_SLUG},onChange)
    .subscribe();
  return ()=>client.removeChannel(channel);
}
