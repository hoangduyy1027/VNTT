const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require(process.env.VNTT_QA_JSDOM||'jsdom');
const repo=require('node:path').resolve(__dirname,'../..'),html=fs.readFileSync(repo+'/dist/index.html','utf8');
const bank=JSON.parse(fs.readFileSync(repo+'/review-bank.json','utf8')).questions,byId=new Map(bank.map(q=>[q.id,q])),KEY='vntt.review.v1';
function create(options={}){
 const errors=[],timers=[],vc=new VirtualConsole();vc.on('jsdomError',e=>{if(e.type!=='css-parsing')errors.push(e.message)});let now=options.now||Date.now();
 const dom=new JSDOM(html,{url:'https://vntt.test/',runScripts:'dangerously',virtualConsole:vc,beforeParse(w){w.HTMLElement.prototype.scrollIntoView=function(){};w.matchMedia=()=>({matches:false});w.setInterval=fn=>{timers.push(fn);return timers.length};w.clearInterval=()=>{};w.Date.now=()=>now;if(options.saved!==undefined)w.localStorage.setItem(KEY,options.saved);if(options.blocked)Object.defineProperty(w,'localStorage',{get(){throw new Error('blocked')}});}});
 const w=dom.window,d=w.document,$=s=>d.querySelector(s),all=s=>[...d.querySelectorAll(s)];
 assert.deepEqual(errors,[]);$('[data-view="review"]').click();
 const change=(s,v)=>{const e=$(s);e.value=String(v);e.dispatchEvent(new w.Event('change',{bubbles:true}))};
 const read=()=>JSON.parse(w.localStorage.getItem(KEY)),draft=()=>read().draft,q=()=>byId.get(draft().ids[draft().index]);
 const configure=(stage='all',type='all',count=10)=>{change('#review-stage',stage);change('#review-type',type);change('#review-count',count)};
 const start=()=>$('#review-config-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 const answer=(question=q(),correct=true)=>{
  if(question.type==='choice')$(`#review-answer-body input[value="${correct?question.answer:(question.answer+1)%4}"]`).click();
  if(question.type==='truefalse')question.statements.forEach((s,i)=>$(`#review-answer-body input[name="review-tf-${i}"][value="${correct?s.answer:!s.answer}"]`).click());
  if(question.type==='match')question.pairs.forEach((p,i)=>change(`#review-answer-body select[data-pair="${p.id}"]`,correct?p.id:question.pairs[(i+1)%question.pairs.length].id));
  if(question.type==='order'){
   const desired=correct?question.correctOrder:[...question.correctOrder].reverse();
   for(let i=0;i<desired.length;i++){let a=draft().answers[question.id]||draft().orders[question.id],pos=a.indexOf(desired[i]);while(pos>i){all('.rv-order-row')[pos].querySelector('button').click();pos--;}}
   if(!draft().answers[question.id])$('#review-answer-body>.rv-secondary')?.click();
  }
 };
 const finish=()=>{$('#review-submit').click();$('#review-confirm-submit').click()};
 return {w,d,$,all,errors,change,read,draft,q,configure,start,answer,finish,advance(ms){now+=ms;timers.forEach(fn=>fn())},close(){assert.deepEqual(errors,[]);dom.window.close()}};
}

assert.equal(bank.length,280);assert.equal(new Set(bank.map(q=>q.id)).size,280);
for(let stage=0;stage<6;stage++){const questions=bank.filter(q=>q.stage===stage);assert.ok(questions.length>=10);assert.ok(questions.filter(q=>q.type==='choice').length>=6);assert.ok(questions.filter(q=>q.type==='truefalse').length>=2);assert.ok(questions.filter(q=>q.type==='order').length>=1);assert.ok(questions.filter(q=>q.type==='match').length>=1)}

// A whole practice session covers every interaction type and only exposes feedback after checking.
let e=create();e.configure(4);e.start();const seen=new Set();
assert.equal(e.$('#review-session').hidden,false);assert.equal(e.$('#review-feedback').hidden,true);
for(let i=0;i<10;i++){
 const q=e.q();seen.add(q.type);e.answer(q);if(q.type==='match'){assert.equal(e.all('.rv-match-selection:not([hidden])').length,q.pairs.length);assert.ok(e.all('.rv-match-selection').every(p=>p.textContent.includes('Đã chọn:')))}assert.equal(e.$('#review-feedback').hidden,true);e.$('#review-check').click();assert.equal(e.$('#review-feedback').hidden,false);assert.match(e.$('#review-feedback').textContent,/Hoàn toàn đúng/);assert.ok(e.all('#review-feedback .rv-source a').length>0);e.$('#review-check').click();
 if(i<9)e.$('#review-next').click();
}
assert.equal(seen.size,4);e.finish();assert.equal(e.read().attempts.length,1);assert.equal(e.read().wrongIds.length,0);assert.equal(e.$('.rv-score-value').textContent,'10 / 10');assert.equal(e.$('#review-results input[type="checkbox"]').checked,false);assert.match(e.$('#profile-progress').textContent,/1 lượt.*10\/10/);const completed=e.read().attempts[0];e.close();

// Partial credit, per-statement explanation, locked answers, source links and return-to-reading.
e=create();e.configure(4,'truefalse');e.start();let q=e.q();q.statements.forEach((s,i)=>e.$(`#review-answer-body input[name="review-tf-${i}"][value="${i===0?!s.answer:s.answer}"]`).click());e.$('#review-check').click();assert.match(e.$('#review-feedback').textContent,/Đúng một phần/);assert.equal(e.all('#review-answer-body input:not(:disabled)').length,0);assert.ok(e.read().wrongIds.includes(q.id));assert.equal(e.all('#review-feedback .rv-answer-detail').length,q.statements.length);e.all('#review-feedback button').find(b=>b.textContent==='Đọc lại thời kỳ liên quan').click();assert.equal(e.$('#view-review').hidden,true);assert.equal(e.$('.article-view-page:not([hidden])').dataset.page,'4');e.$('[data-view="review"]').click();assert.equal(e.$('#review-feedback').hidden,false);e.close();

// Examination mode saves editable answers, flags, navigation and checks on submission only.
e=create();e.$('[data-review-mode="exam"]').click();e.configure('all','all',20);e.change('#review-duration',10);e.start();assert.ok(e.draft().deadline);e.answer(e.q(),false);e.$('#review-flag').click();assert.equal(e.$('#review-flag').getAttribute('aria-pressed'),'true');assert.equal(e.$('#review-feedback').hidden,true);e.all('#review-question-grid button')[19].click();e.answer();e.$('#review-submit').click();assert.match(e.$('#review-submit-message').textContent,/18 câu/);e.$('#review-cancel-submit').click();assert.equal(e.$('#review-submit-confirm').hidden,true);const draftText=JSON.stringify(e.read());e.finish();assert.equal(e.read().attempts.length,1);assert.equal(e.read().draft,null);assert.equal(e.$('.rv-score-value').textContent,'0,5 / 10');assert.equal(e.read().wrongIds.length,19);e.$('#review-results .rv-actions .rv-primary').click();assert.equal(e.draft().mode,'practice');assert.equal(e.draft().ids.length,19);e.close();

// A reload restores the exact draft, answer and flag state; the deadline is absolute.
e=create({saved:draftText});assert.equal(e.$('#review-resume').hidden,false);e.$('#review-resume button').click();assert.equal(e.draft().index,19);e.all('#review-question-grid button')[0].click();assert.equal(e.$('#review-flag').getAttribute('aria-pressed'),'true');assert.equal(e.$('#review-progress').value,2);assert.equal(e.$('#review-feedback').hidden,true);e.close();

// Timeout submits once, retains the deadline timestamp and grades saved answers.
e=create({now:1000000});e.$('[data-review-mode="exam"]').click();e.configure(5,'choice',10);e.change('#review-duration',10);e.start();const deadline=e.draft().deadline;e.answer();e.advance(600001);assert.equal(e.$('#review-results').hidden,false);assert.match(e.$('#review-results').textContent,/Đã hết thời gian/);assert.equal(e.read().attempts[0].finishedAt,deadline);e.advance(10000);assert.equal(e.read().attempts.length,1);e.close();
const expired=JSON.parse(draftText);expired.draft.startedAt=1000000;expired.draft.deadline=1001000;e=create({saved:JSON.stringify(expired),now:2000000});assert.equal(e.read().draft,null);assert.equal(e.read().attempts[0].finishReason,'time');e.close();

// Reviewing older results while an exam is active must not replace either session's answers.
const seeded={version:1,attempts:[completed],wrongIds:[],draft:null};e=create({saved:JSON.stringify(seeded),now:Date.now()});e.$('[data-review-mode="exam"]').click();e.change('#review-duration',10);e.start();e.answer();const activeId=e.draft().id;e.$('#review-return').click();e.$('#review-history-list button').click();assert.equal(e.$('.rv-score-value').textContent,'10 / 10');e.advance(1000);const filter=e.$('.rv-results-filter input');filter.checked=false;filter.dispatchEvent(new e.w.Event('change',{bubbles:true}));assert.equal(e.all('.rv-result-question').length,10);assert.equal(e.read().draft.id,activeId);e.advance(600000);assert.equal(e.read().attempts.length,2);assert.equal(e.read().attempts[0].id,activeId);e.close();

// Empty filters, unavailable storage and corrupted state remain usable.
e=create();e.configure(0);e.change('#review-topic','diplomacy');assert.equal(e.$('#review-start').disabled,true);assert.match(e.$('#review-availability').textContent,/Chưa có câu hỏi/);e.close();
const invalidDraft=JSON.parse(draftText);const orderId=invalidDraft.draft.ids.find(id=>byId.get(id).type==='order');if(orderId)invalidDraft.draft.orders[orderId]=['unknown'];invalidDraft.draft.answers[invalidDraft.draft.ids[0]]='invalid';e=create({saved:JSON.stringify(invalidDraft)});assert.equal(e.$('#review-resume').hidden,true);e.close();
e=create({saved:'invalid json'});assert.equal(e.$('#review-resume').hidden,true);e.configure(1,'choice');e.start();assert.equal(e.$('#review-session').hidden,false);e.close();
e=create({blocked:true});assert.match(e.$('#review-storage-note').textContent,/không lưu được/);e.configure(1,'choice');e.start();const selected=e.all('#review-answer-body input')[0];selected.click();e.$('#review-check').click();assert.equal(e.$('#review-feedback').hidden,false);e.close();
console.log(JSON.stringify({passed:true,questions:bank.length,stages:6,questionTypes:4,verified:['sourced bank schema','all practice types','full and partial scoring','exam answers hidden until submit','flags and navigation','submission warning','targeted retry','draft restore','absolute timer and single timeout submit','historical result isolation','empty scope and storage failure','read-back navigation and profile summary']},null,2));
