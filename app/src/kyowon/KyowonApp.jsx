import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ArrowDown,ArrowUpRight,Check,CheckCircle2,ChevronRight,Copy,Heart,MessageCircle,Plus,QrCode,RefreshCw,Search,Send,X} from 'lucide-react';
import {QRCodeSVG} from 'qrcode.react';
import * as api from './api.js';
import WorkshopButton from './WorkshopButton.jsx';
import {CATEGORIES,categoryLabel,questionLink,selectQuestions,validateQuestion} from './workshop.js';

const DRAFT_KEY='kyowon-hrd-question-draft-v1';
const PAGE_URL=questionLink(window.location.href);
const STARTERS=[
  ['업무에 적용하기','우리 팀의 반복 업무에서 AI를 먼저 적용할 과제는 어떻게 고르면 좋을까요?','needs'],
  ['교육 효과 확인하기','교육이 실제 업무의 변화로 이어졌는지 어떤 자료로 확인하면 좋을까요?','evaluation'],
  ['도구 사용이 막힐 때','AI 도구에 자료를 넣고 원하는 결과를 얻기까지 어떤 순서로 시도하면 좋을까요?','other']
];
function savedDraft(){try{return JSON.parse(localStorage.getItem(DRAFT_KEY)||'{}');}catch{return {};}}
function dateLabel(value){
  const date=new Date(value);
  return Number.isNaN(date.getTime())?'':new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(date);
}
async function copyText(text){
  if(navigator.clipboard){try{await navigator.clipboard.writeText(text);return true;}catch{}}
  const field=document.createElement('textarea');field.value=text;field.setAttribute('readonly','');
  field.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(field);field.select();
  let copied=false;try{copied=document.execCommand('copy');}catch{}field.remove();return copied;
}
function Modal({title,eyebrow,onClose,children,className=''}){
  const ref=useRef(null),returnFocus=useRef(document.activeElement);
  useEffect(()=>{
    const previous=returnFocus.current;const previousOverflow=document.body.style.overflow;
    ref.current.showModal();document.body.style.overflow='hidden';ref.current.querySelector('h2')?.focus();
    return()=>{document.body.style.overflow=previousOverflow;if(ref.current?.open)ref.current.close();previous?.focus?.({preventScroll:true});};
  },[]);
  return <dialog ref={ref} className={'kw-dialog '+className} aria-labelledby="dialog-title"
    onCancel={event=>{event.preventDefault();onClose();}}
    onClick={event=>{if(event.target===event.currentTarget){const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)onClose();}}}>
    <header className="dialog-head"><div><span className="eyebrow">{eyebrow}</span><h2 id="dialog-title" tabIndex={-1}>{title}</h2></div><WorkshopButton type="button" className="icon-button" onClick={onClose} aria-label="닫기"><X/></WorkshopButton></header>
    <div className="dialog-body">{children}</div>
  </dialog>;
}
function Share({onClose,notify}){
  const [copyFailed,setCopyFailed]=useState(false);
  return <Modal title="같은 질문 공간으로 초대하세요" eyebrow="함께 참여하기" onClose={onClose} className="share-dialog">
    <p>휴대전화 카메라로 QR코드를 스캔하면<br/>이 페이지로 바로 연결됩니다.</p>
    <div className="qr-frame"><QRCodeSVG value={PAGE_URL} size={218} level="M" marginSize={2} title="교원그룹 인재개발팀 질문과 답변 접속 QR코드"/></div>
    <label className="link-label" htmlFor="share-address">접속 주소</label><input id="share-address" className="share-address" value={PAGE_URL} readOnly onFocus={event=>event.target.select()}/>
    <WorkshopButton type="button" className="button primary full" onClick={async()=>{const ok=await copyText(PAGE_URL);setCopyFailed(!ok);if(ok)notify('접속 주소를 복사했습니다.');}}><Copy size={17}/> 접속 주소 복사</WorkshopButton>
    {copyFailed&&<p className="form-error" role="alert">위 주소를 선택해 직접 복사해 주세요.</p>}
  </Modal>;
}
function Reaction({question,busy,onLike,disabled=false}){
  return <WorkshopButton type="button" className={'reaction-button '+(question.reacted?'active':'')} aria-pressed={Boolean(question.reacted)}
    aria-label={'공감 '+(question.reacted?'취소':'하기')+' · 현재 '+question.reaction_count+'명'}
    disabled={disabled||busy} onClick={()=>onLike(question)}><Heart size={17} fill={question.reacted?'currentColor':'none'}/><span>공감</span><strong>{question.reaction_count||0}</strong></WorkshopButton>;
}
function QuestionDetail({question,number,onClose,onLike,likeBusy,canWrite,refresh,notify}){
  const [replies,setReplies]=useState([]),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState(false);
  const [answer,setAnswer]=useState(''),[submitting,setSubmitting]=useState(false),[error,setError]=useState('');
  const locked=useRef(false);
  const load=useCallback(async()=>{setLoadError(false);try{setReplies(await api.readReplies(question.id));}catch{setLoadError(true);}finally{setLoading(false);}},[question.id]);
  useEffect(()=>{load();},[load,question.reply_count]);
  async function submit(event){
    event.preventDefault();if(!canWrite||locked.current)return;
    if(Array.from(answer.trim()).length<2){setError('답변을 2자 이상 적어 주세요.');return;}
    locked.current=true;setSubmitting(true);setError('');
    try{await api.addReply(question.id,answer);setAnswer('');await load();await refresh(true);notify('답변을 등록했습니다.');}
    catch{setError('답변을 등록하지 못했습니다. 내용을 유지했으니 연결을 확인한 뒤 다시 시도해 주세요.');}
    finally{locked.current=false;setSubmitting(false);}
  }
  return <Modal title={'질문 '+number} eyebrow={categoryLabel(question.category)} onClose={onClose} className="question-dialog">
    <div className="detail-meta"><span>익명 참여자</span><time dateTime={question.created_at}>{dateLabel(question.created_at)}</time></div>
    <p className="detail-question">{question.content}</p>
    <div className="detail-actions"><Reaction question={question} busy={likeBusy} onLike={onLike} disabled={!canWrite}/><WorkshopButton className="text-button" type="button" onClick={async()=>notify(await copyText(questionLink(PAGE_URL,question.id))?'질문 주소를 복사했습니다.':'주소창의 질문 링크를 직접 복사해 주세요.')}><Copy size={15}/> 질문 링크</WorkshopButton></div>
    <section className="answers" aria-labelledby="answers-title"><h3 id="answers-title">답변과 의견 <span>{question.reply_count||0}</span></h3>
      {loading?<p className="quiet">답변을 불러오고 있습니다.</p>:loadError?<div className="inline-error" role="alert">답변을 불러오지 못했습니다. <WorkshopButton type="button" className="text-button" onClick={load}>다시 불러오기</WorkshopButton></div>:replies.length===0?<div className="answer-empty"><MessageCircle size={22}/><p>이 질문에 도움이 되는 경험이 있나요?<br/>첫 답변을 남겨 주세요.</p></div>:replies.map(reply=><article key={reply.id} className={'answer '+(reply.author_role==='facilitator'?'facilitator':'')}><header><strong>{reply.author_role==='facilitator'?<><CheckCircle2 size={15}/> 진행자 답변</>:'참여자 답변'}</strong><time dateTime={reply.created_at}>{dateLabel(reply.created_at)}</time></header><p>{reply.content}</p></article>)}
    </section>
    <form className="answer-form" onSubmit={submit}><label htmlFor="answer">나의 경험과 답변 더하기</label><textarea id="answer" value={answer} maxLength={2000} rows={4} disabled={!canWrite||submitting} onChange={event=>{setAnswer(event.target.value);setError('');}} placeholder="질문과 연결되는 방법이나 경험을 나눠 주세요."/>
      <div className="answer-form-footer"><span>{canWrite?'등록한 답변은 모두에게 보입니다.':'현재 답변을 등록할 수 없습니다.'}</span><WorkshopButton type="submit" className="button primary" disabled={!canWrite||submitting||answer.trim().length<2}>{submitting?'등록 중…':'답변 등록'}<Send size={16}/></WorkshopButton></div>
      {error&&<p className="form-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}
export default function KyowonApp(){
  const initial=useRef(savedDraft());
  const [draft,setDraft]=useState(initial.current.content||''),[topic,setTopic]=useState(initial.current.category||'other'),[draftSaved,setDraftSaved]=useState(false);
  const [room,setRoom]=useState(null),[questions,setQuestions]=useState([]),[connection,setConnection]=useState('loading'),[refreshing,setRefreshing]=useState(false);
  const [query,setQuery]=useState(''),[category,setCategory]=useState('all'),[sort,setSort]=useState('newest');
  const [posting,setPosting]=useState(false),[formError,setFormError]=useState(''),[likeBusy,setLikeBusy]=useState({});
  const [selected,setSelected]=useState(null),[shareOpen,setShareOpen]=useState(false),[toast,setToast]=useState('');
  const generation=useRef(0),postLock=useRef(false),likeLocks=useRef(new Set()),toastTimer=useRef(),textarea=useRef(null);
  const canWrite=connection==='ready'&&Boolean(room?.is_open);
  const shown=useMemo(()=>selectQuestions(questions,{query,category,sort}),[questions,query,category,sort]);
  const numbers=useMemo(()=>new Map([...questions].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)||a.id.localeCompare(b.id)).map((item,index)=>[item.id,index+1])),[questions]);
  const selectedQuestion=questions.find(item=>item.id===selected);
  const answered=questions.filter(item=>Number(item.reply_count)>0).length;
  function notify(message){setToast(message);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),3600);}
  const refresh=useCallback(async(silent=false)=>{
    const version=++generation.current;if(!silent)setRefreshing(true);
    try{const data=await api.readBoard();if(version!==generation.current)return;setRoom(data.room);setQuestions(data.questions);setConnection('ready');return data;}
    catch{if(version===generation.current)setConnection('error');}
    finally{if(version===generation.current)setRefreshing(false);}
  },[]);
  useEffect(()=>{
    refresh();let timer;
    const unsubscribe=api.subscribe(()=>{clearTimeout(timer);timer=setTimeout(()=>refresh(true),250);});
    const poll=setInterval(()=>{if(!document.hidden)refresh(true);},20000);
    return()=>{unsubscribe();clearInterval(poll);clearTimeout(timer);clearTimeout(toastTimer.current);generation.current++;};
  },[refresh]);
  useEffect(()=>{
    try{if(draft){localStorage.setItem(DRAFT_KEY,JSON.stringify({content:draft,category:topic}));setDraftSaved(true);}else{localStorage.removeItem(DRAFT_KEY);setDraftSaved(false);}}catch{setDraftSaved(false);}
  },[draft,topic]);
  useEffect(()=>{
    const read=()=>{const id=window.location.hash.replace(/^#question-/,'');if(questions.some(item=>item.id===id))setSelected(id);};
    read();window.addEventListener('hashchange',read);return()=>window.removeEventListener('hashchange',read);
  },[questions]);
  function openQuestion(id){setSelected(id);window.history.replaceState(null,'',questionLink(PAGE_URL,id));}
  function closeQuestion(){setSelected(null);window.history.replaceState(null,'',PAGE_URL);}
  async function ask(event){
    event.preventDefault();if(!canWrite||postLock.current)return;
    const issue=validateQuestion(draft,topic);if(issue){setFormError(issue);textarea.current?.focus();return;}
    postLock.current=true;setPosting(true);setFormError('');
    try{const id=await api.addQuestion(draft,topic);setDraft('');await refresh(true);notify('질문을 등록했습니다.');openQuestion(id);}
    catch{setFormError('질문을 등록하지 못했습니다. 초안은 그대로 두었으니 잠시 후 다시 시도해 주세요.');}
    finally{postLock.current=false;setPosting(false);}
  }
  async function like(question){
    if(!canWrite||likeLocks.current.has(question.id))return;
    likeLocks.current.add(question.id);setLikeBusy(current=>({...current,[question.id]:true}));
    try{await api.toggleReaction(question);await refresh(true);}
    catch{notify('공감을 반영하지 못했습니다. 잠시 후 다시 시도해 주세요.');}
    finally{likeLocks.current.delete(question.id);setLikeBusy(current=>({...current,[question.id]:false}));}
  }
  return <div className="kyowon-page">
    <a className="skip-link" href="#questions">질문 목록으로 바로 가기</a>
    <header className="site-header"><div className="header-inner"><a className="wordmark" href={PAGE_URL} aria-label="교원그룹 인재개발팀 질문과 답변"><span className="brand-symbol" aria-hidden="true"><MessageCircle size={22}/></span><span><strong>교원그룹</strong><span className="team-label">인재개발팀</span></span></a><nav aria-label="주요 메뉴"><a href="#ask">질문 남기기</a><a href="#questions">모두의 질문</a><WorkshopButton type="button" className="qr-button" aria-label="QR로 참여" onClick={()=>setShareOpen(true)}><QrCode size={18}/><span className="qr-button-label">QR로 참여</span></WorkshopButton></nav></div></header>
    <main>
      <section className="hero" aria-labelledby="page-title"><div className="hero-copy"><div className="eyebrow"><span className="orange-line"/>HRD × AI WORKSHOP</div><h1 id="page-title">인재개발팀의<br/><span>질문과 답변</span></h1><p>교육 기획·운영·평가에서 생긴 질문을 남기고,<br className="desktop-break"/> 답변과 실무 경험을 나눕니다.</p><a className="hero-link" href="#ask">지금 궁금한 점 남기기 <ArrowDown size={16}/></a></div>
        <div className="hero-note" aria-label="워크숍 질문 안내"><span className="note-index">OUR NEXT QUESTION</span><div className="question-mark" aria-hidden="true">?</div><p>교육 업무에서<br/>막힌 점을 나눕니다.</p><div className="note-footer"><span>기획에서 성과까지</span><ArrowUpRight size={22}/></div></div>
      </section>
      <section className="compose-section" id="ask" aria-labelledby="ask-title"><div className="compose-intro"><span className="section-number">01 — QUESTION</span><h2 id="ask-title">어떤 점이<br/> 궁금한가요?</h2><p>지금 배우는 내용이나<br className="desktop-break"/> 현업에서 풀고 싶은 일을 적어 주세요.</p><div className="prompt-starters"><span>이런 질문으로 시작해 보세요</span>{STARTERS.map(([label,text,id])=><WorkshopButton type="button" key={id} onClick={()=>{setDraft(text);setTopic(id);textarea.current?.focus();}}><Plus size={14}/>{label}</WorkshopButton>)}</div></div>
        <form className="question-form" onSubmit={ask}><div className="form-title"><label htmlFor="question">나의 질문</label><span className="anonymous-label">이름 없이 참여</span></div><textarea id="question" ref={textarea} placeholder="궁금한 점과 업무 상황을 적어 주세요." value={draft} onChange={event=>{setDraft(event.target.value);setFormError('');}} maxLength={3000} rows={6} disabled={posting} aria-describedby="question-help"/>
          <div className="compose-meta"><label htmlFor="question-topic">질문 주제</label><select id="question-topic" value={topic} onChange={event=>setTopic(event.target.value)}>{CATEGORIES.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select><span className="character-count">{Array.from(draft).length.toLocaleString()} / 3,000</span></div>
          <div className="form-footer"><div><p id="question-help">등록한 질문과 답변은 이 페이지에서 함께 볼 수 있습니다.</p>{draftSaved&&<span className="draft-saved"><Check size={12}/> 이 기기에 초안 저장됨</span>}</div><WorkshopButton className="button primary" type="submit" disabled={!canWrite||posting||draft.trim().length<4}>{posting?'등록 중…':'질문 등록'}<ArrowUpRight size={18}/></WorkshopButton></div>
          {formError&&<p className="form-error" role="alert">{formError}</p>}
          {connection==='error'&&<div className="connection-note" role="status"><div><strong>게시판 연결을 준비하고 있습니다.</strong><p>질문 초안은 이 기기에 보관됩니다. 연결 후 등록할 수 있습니다.</p></div><WorkshopButton className="text-button" type="button" onClick={()=>refresh()} disabled={refreshing}><RefreshCw size={15} className={refreshing?'spin':''}/> 다시 연결</WorkshopButton></div>}
          {connection==='ready'&&!room?.is_open&&<div className="connection-note" role="status"><p>질문 접수가 마감되어 지금은 등록된 질문과 답변을 읽을 수 있습니다.</p></div>}
        </form>
      </section>
      <section className="questions-section" id="questions" aria-labelledby="questions-title"><div className="section-heading"><div><span className="section-number">02 — CONVERSATION</span><h2 id="questions-title">모두의 질문 <span>{connection==='ready'?questions.length:'—'}</span></h2><p>나에게도 필요한 질문이라면 공감으로 알려 주세요.</p></div><div className={'connection-status '+connection}><span/>{connection==='loading'?'연결 확인 중':connection==='error'?'연결 준비 중':room?.is_open?'질문 접수 중':'읽기 전용'}</div></div>
        <div className="feed-tools"><div className="sort-tabs" role="group" aria-label="질문 정렬"><WorkshopButton type="button" aria-pressed={sort==='newest'} onClick={()=>setSort('newest')}>최신순</WorkshopButton><WorkshopButton type="button" aria-pressed={sort==='popular'} onClick={()=>setSort('popular')}>공감순</WorkshopButton><WorkshopButton type="button" aria-pressed={sort==='answered'} onClick={()=>setSort('answered')}>답변 있는 질문 <span className="sort-count">{answered}</span></WorkshopButton></div><div className="feed-search"><label className="search-field"><Search size={17}/><input type="search" aria-label="질문 검색" placeholder="질문 검색" value={query} onChange={event=>setQuery(event.target.value)}/></label><select aria-label="질문 주제 필터" value={category} onChange={event=>setCategory(event.target.value)}><option value="all">모든 주제</option>{CATEGORIES.map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></div></div>
        {connection==='loading'?<div className="feed-placeholder" role="status"><RefreshCw className="spin" size={26}/><h3>질문을 불러오고 있습니다.</h3></div>:shown.length===0?<div className="feed-placeholder"><span className="empty-icon"><MessageCircle size={30}/></span><h3>{query||category!=='all'||sort==='answered'?'조건에 맞는 질문이 없습니다.':connection==='error'?'연결 후 모두의 질문을 볼 수 있습니다.':'첫 질문을 기다리고 있습니다.'}</h3><p>{query||category!=='all'||sort==='answered'?'검색어나 주제를 바꿔 다시 살펴보세요.':connection==='error'?'지금 떠오른 질문을 위 입력창에 적어 두세요.':'작은 궁금증도 좋습니다. 함께 나누고 싶은 질문을 남겨 주세요.'}</p>{query||category!=='all'||sort==='answered'?<WorkshopButton type="button" className="text-button" onClick={()=>{setQuery('');setCategory('all');setSort('newest');}}>전체 질문 보기 <ChevronRight size={15}/></WorkshopButton>:<a href="#ask" className="text-button">질문 적으러 가기 <ChevronRight size={15}/></a>}</div>:<div className="question-grid">{shown.map(question=><article className="question-card" key={question.id}><div className="card-meta"><span className="topic-label">{categoryLabel(question.category)}</span><time dateTime={question.created_at}>{dateLabel(question.created_at)}</time></div><WorkshopButton type="button" className="question-content-button" aria-haspopup="dialog" onClick={()=>openQuestion(question.id)}><span className="question-number">Q{String(numbers.get(question.id)).padStart(2,'0')}</span><h3>{question.content}</h3></WorkshopButton><footer><Reaction question={question} busy={likeBusy[question.id]} onLike={like} disabled={!canWrite}/><WorkshopButton className={'reply-button '+(question.reply_count?'has-answer':'')} type="button" onClick={()=>openQuestion(question.id)} aria-haspopup="dialog"><MessageCircle size={17}/>답변 <strong>{question.reply_count||0}</strong><ChevronRight size={15}/></WorkshopButton></footer></article>)}</div>}
        {questions.length>0&&<p className="feed-count" aria-live="polite">전체 {questions.length}개 중 {shown.length}개의 질문을 보고 있습니다.</p>}
      </section>
    </main>
    <footer className="site-footer"><div><span className="footer-wordmark">교원그룹 <span>인재개발팀</span></span><p>질문과 답변을 모아 다음 교육에 활용합니다.</p></div><WorkshopButton type="button" className="text-button" onClick={()=>setShareOpen(true)}><QrCode size={17}/> 참여 링크 나누기</WorkshopButton></footer>
    {selectedQuestion&&<QuestionDetail question={selectedQuestion} number={numbers.get(selectedQuestion.id)} onClose={closeQuestion} onLike={like} likeBusy={likeBusy[selectedQuestion.id]} canWrite={canWrite} refresh={refresh} notify={notify}/>}
    {shareOpen&&<Share onClose={()=>setShareOpen(false)} notify={notify}/>}
    <div className={'toast '+(toast?'visible':'')} role="status" aria-live="polite">{toast&&<><CheckCircle2 size={17}/>{toast}</>}</div>
  </div>;
}
