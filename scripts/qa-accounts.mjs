import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createAPI} from '../worker/api.mjs';
const bank=JSON.parse(readFileSync('review-bank.json')).questions,api=createAPI(bank),sql=new DatabaseSync(':memory:');
sql.exec(readFileSync('drizzle/0000_learning_accounts.sql','utf8').replaceAll('--> statement-breakpoint',''));
const DB={prepare(query){const stmt=sql.prepare(query);return {bind(...args){return {run:async()=>stmt.run(...args),first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)})}}};},async batch(stmts){sql.exec('BEGIN');try{const values=[];for(const s of stmts)values.push(await s.run());sql.exec('COMMIT');return values;}catch(e){sql.exec('ROLLBACK');throw e;}}};
const q=bank.find(q=>q.type==='choice'),now=Date.now();
const session={id:'attempt_qa_1',mode:'practice',startedAt:now-60000,finishedAt:now,ids:[q.id],answers:{[q.id]:q.answer},score:0,user_id:'someone-else'};
async function call(path='/api/attempts',user='one',body,extra={}){return api(new Request('https://test.example'+path,{method:body?'POST':'GET',headers:{...(user?{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.test'}:{}),...(body?{'Origin':'https://test.example','Content-Type':'application/json'}:{}),...extra},...(body?{body:JSON.stringify(body)}:{})}),{DB});}
assert.equal((await call('/api/attempts',null)).status,401);
assert.equal((await call('/api/me',null)).status,401);
assert.equal((await call('/api/attempts','one',session,{'Origin':'https://evil.test'})).status,403);
assert.equal((await call('/api/attempts','one',{...session,ids:['bad']})).status,400);
assert.equal((await call('/api/attempts','one',{...session,answers:{[q.id]:10000}})).status,400);
let saved=await (await call('/api/attempts','one',session)).json();assert.equal(saved.score,10);assert.equal(saved.correct,1);
assert.equal((await call('/api/attempts','one',session)).status,200);
let first=await(await call()).json();assert.equal(first.items.length,1);
assert.equal((await(await call('/api/attempts','two')).json()).items.length,0);
assert.equal((await call('/api/attempts','one',{...session,answers:{[q.id]:(q.answer+1)%q.options.length}})).status,409);
assert.equal((await(await call('/api/attempts','two',session)).json()).score,10);
for(let i=0;i<24;i++)assert.equal((await call('/api/attempts','one',{...session,id:'page_'+i,finishedAt:now-i})).status,200);
const page=await(await call()).json();assert.equal(page.items.length,20);assert.equal(page.nextOffset,20);assert.equal((await(await call('/api/attempts?offset=20')).json()).items.length,5);
for(const type of ['truefalse','order','match']){const item=bank.find(q=>q.type===type);const answers=type==='truefalse'?Object.fromEntries(item.statements.map((s,i)=>[i,s.answer])):type==='order'?item.correctOrder:Object.fromEntries(item.pairs.map(p=>[p.id,p.id]));assert.equal((await(await call('/api/attempts','one',{...session,id:type,ids:[item.id],answers:{[item.id]:answers}})).json()).score,10);}
assert.equal((await call('/api/attempts?offset=-1')).status,400);
// Frontend: real existing app, fake transport only, no real user records.
const {createRequire}=await import('node:module');const require=createRequire(import.meta.url);const {JSDOM}=require(process.env.VNTT_QA_JSDOM);
const writes=[];let state={items:[],nextOffset:null};
const dom=new JSDOM(readFileSync('dist/index.html','utf8'),{url:'https://test.example/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};w.fetch=async(url,opt={})=>{if(opt.method==='POST'){writes.push(JSON.parse(opt.body));return new Response(JSON.stringify({saved:true}),{headers:{'content-type':'application/json'}});}return new Response(JSON.stringify(url==='/api/me'?{user:{email:'learner@example.test'}}:state),{headers:{'content-type':'application/json'}});};}});
await new Promise(r=>setTimeout(r,100));assert.match(dom.window.document.getElementById('account-identity').textContent,/learner/);assert.equal(dom.window.document.getElementById('account-import').hidden,false);
dom.window.document.dispatchEvent(new dom.window.CustomEvent('vntt:attempt-finished',{detail:session}));await new Promise(r=>setTimeout(r,60));assert.equal(writes.length,1);assert.equal(writes[0].id,session.id);
dom.window.localStorage.setItem('vntt.review.v1',JSON.stringify({version:1,attempts:[session],draft:{id:'keep'}}));dom.window.document.getElementById('account-import').click();await new Promise(r=>setTimeout(r,60));assert.equal(writes.length,2);assert.equal(JSON.parse(dom.window.localStorage.getItem('vntt.review.v1')).draft.id,'keep');dom.window.close();
console.log('PASS: authentication, ownership isolation, server grading (4 formats), invalid input, CSRF, idempotency, conflict protection, pagination, account UI, finish upload, explicit import, local draft retained.');
