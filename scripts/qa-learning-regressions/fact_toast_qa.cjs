const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require(process.env.VNTT_QA_JSDOM||'jsdom');
const repo=require('node:path').resolve(__dirname,'../..'),code=fs.readFileSync(repo+'/fact-toast.js','utf8'),data=JSON.parse(fs.readFileSync(repo+'/historical-facts.json','utf8'));
const sources={};for(const file of ['historical-content-review.json','subperiod-reading.json','modern-study.json','historical-facts.json'])Object.assign(sources,JSON.parse(fs.readFileSync(repo+'/'+file,'utf8')).sources);
const PERIOD=300000,KEY='vntt.fact-toast.v1';
function create(options={}){
 const errors=[],vc=new VirtualConsole();vc.on('jsdomError',error=>errors.push(error.message));
 const dom=new JSDOM('<!doctype html><html><body><input id="reading-position" value="1010"></body></html>',{url:'https://vntt.test/',runScripts:'outside-only',virtualConsole:vc});
 const w=dom.window,d=w.document,tasks=new Map();let now=options.now??1000000,hidden=Boolean(options.hidden),counter=0;
 Object.defineProperty(d,'visibilityState',{configurable:true,get:()=>hidden?'hidden':'visible'});w.Date.now=()=>now;w.Math.random=()=>.314159;
 w.setTimeout=(fn,delay=0)=>{const id=++counter;tasks.set(id,{fn,at:now+Number(delay)});return id};w.clearTimeout=id=>tasks.delete(id);
 if(options.saved!==undefined)w.sessionStorage.setItem(KEY,options.saved);
 if(options.blocked)Object.defineProperty(w,'sessionStorage',{get(){throw new Error('Storage unavailable')}});
 d.querySelector('input').focus();w.__app={facts:options.facts??data.facts,sources,context:options.context};w.eval(code+'\nwindow.__controller=initializeHistoricalFactToast(window.__app);');
 const toast=()=>d.getElementById('history-fact-toast'),id=()=>toast()?.dataset.factId,read=()=>JSON.parse(w.sessionStorage.getItem(KEY));
 function advance(ms){const end=now+ms;let count=0;while(true){const entry=[...tasks.entries()].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!entry)break;assert.ok(++count<1000,'timer loop');const [key,t]=entry;tasks.delete(key);now=t.at;t.fn();}now=end;}
 return {w,d,tasks,toast,id,read,now:()=>now,advance,close(){d.getElementById('history-fact-toast-close')?.click()},visibility(value){hidden=value;d.dispatchEvent(new w.Event('visibilitychange'))},reloadState:()=>w.sessionStorage.getItem(KEY),dispose(){w.__controller?.destroy();assert.deepEqual(errors,[]);dom.window.close()}};
}

let e=create();assert.ok(e.toast());assert.equal(e.toast().hidden,false);assert.equal(e.d.activeElement.id,'reading-position');assert.equal(e.tasks.size,1);assert.ok(e.toast().querySelector('a').href.startsWith('https://'));assert.equal(e.toast().querySelector('a').rel,'noopener noreferrer');const first=e.id();
e.advance(PERIOD-1);assert.equal(e.id(),first);assert.equal(e.toast().hidden,false);e.advance(1);const second=e.id();assert.notEqual(second,first);assert.equal(e.toast().hidden,false);assert.equal(e.tasks.size,1);e.dispose();

// Closing uses a fresh five-minute delay, independently of the previous rotation deadline.
e=create();e.advance(240000);const beforeClose=e.id();e.d.getElementById('history-fact-toast-close').focus();e.close();assert.equal(e.toast().hidden,true);assert.equal(e.read().dueAt,e.now()+PERIOD);assert.equal(e.d.activeElement.id,'reading-position');const deadline=e.read().dueAt;e.advance(1000);e.close();assert.equal(e.read().dueAt,deadline);e.advance(PERIOD-1001);assert.equal(e.toast().hidden,true);e.advance(1);assert.equal(e.toast().hidden,false);assert.notEqual(e.id(),beforeClose);e.dispose();

// Reloading preserves the visible card and its remaining rotation time.
e=create();e.advance(120000);const visibleState=e.reloadState(),visibleId=e.id(),visibleNow=e.now(),visibleDue=e.read().dueAt;e.dispose();
e=create({now:visibleNow,saved:visibleState});assert.equal(e.id(),visibleId);assert.equal(e.read().dueAt,visibleDue);assert.equal(e.toast().hidden,false);e.advance(PERIOD-120001);assert.equal(e.id(),visibleId);e.advance(1);assert.notEqual(e.id(),visibleId);e.dispose();

// Reloading a dismissed card never bypasses its cooldown.
e=create();e.advance(10000);e.close();e.advance(60000);const hiddenState=e.reloadState(),hiddenNow=e.now(),hiddenId=e.id();e.dispose();
e=create({now:hiddenNow,saved:hiddenState});assert.equal(e.toast().hidden,true);e.advance(239999);assert.equal(e.toast().hidden,true);e.advance(1);assert.equal(e.toast().hidden,false);assert.notEqual(e.id(),hiddenId);e.dispose();
e=create({now:hiddenNow+PERIOD,saved:hiddenState});assert.equal(e.toast().hidden,false);assert.notEqual(e.id(),hiddenId);assert.equal(e.read().dueAt,e.now()+PERIOD);e.dispose();

// Background tabs resume with one fresh card, with no burst of missed rotations.
e=create();const backgroundId=e.id();e.visibility(true);assert.equal(e.tasks.size,0);e.advance(20*PERIOD);assert.equal(e.id(),backgroundId);e.visibility(false);assert.notEqual(e.id(),backgroundId);assert.equal(e.read().remaining.length,data.facts.length-2);assert.equal(e.tasks.size,1);assert.equal(e.read().dueAt,e.now()+PERIOD);e.dispose();

// All catalog facts appear before the sequence repeats; the cycle boundary also avoids an immediate repeat.
e=create();const seen=new Set([e.id()]);for(let i=1;i<data.facts.length;i++){e.advance(PERIOD);assert.ok(!seen.has(e.id()));seen.add(e.id());}assert.equal(seen.size,data.facts.length);const last=e.id();e.advance(PERIOD);assert.notEqual(e.id(),last);e.dispose();

// Escape works from inside the card, and initializing twice cannot make duplicate cards or timers.
e=create();const close=e.d.getElementById('history-fact-toast-close');assert.match(close.getAttribute('aria-label'),/5 phút/);close.focus();close.dispatchEvent(new e.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(e.toast().hidden,true);assert.equal(e.d.activeElement.id,'reading-position');const secondController=e.w.initializeHistoricalFactToast(e.w.__app);assert.equal(secondController,null);assert.equal(e.d.querySelectorAll('#history-fact-toast').length,1);assert.equal(e.tasks.size,1);e.dispose();

// BFCache and broken/disabled storage remain safe.
e=create();e.w.dispatchEvent(new e.w.Event('pagehide'));assert.equal(e.tasks.size,0);e.advance(PERIOD+1);e.w.dispatchEvent(new e.w.Event('pageshow'));assert.equal(e.tasks.size,1);assert.equal(e.read().dueAt,e.now()+PERIOD);e.dispose();
e=create({saved:'not json'});assert.equal(e.toast().hidden,false);e.dispose();
e=create({blocked:true});const blockedFirst=e.id();e.close();e.advance(PERIOD);assert.equal(e.toast().hidden,false);assert.notEqual(e.id(),blockedFirst);e.dispose();
e=create({facts:[]});assert.equal(e.toast(),null);assert.equal(e.tasks.size,0);e.dispose();
// Context chooses the next scheduled fact, preserves cooldown and never repeats inside the bag.
let context={stage:4,from:1945,to:1954};e=create({context:()=>context});
assert.equal(data.facts.find(f=>f.id===e.id()).stage,4);assert.ok(data.facts.find(f=>f.id===e.id()).from<=1954);const contextFirst=e.id(),due=e.read().dueAt;
context={stage:2,from:1009,to:1225};e.advance(PERIOD-1);assert.equal(e.id(),contextFirst);assert.equal(e.read().dueAt,due);e.advance(1);const ly=data.facts.find(f=>f.id===e.id());assert.equal(ly.stage,2);assert.ok(ly.from<=1225&&ly.to>=1009);
const contextSeen=new Set([contextFirst,e.id()]);for(let i=2;i<data.facts.length;i++){context={stage:i%6,from:-800000,to:2026};e.advance(PERIOD);assert.ok(!contextSeen.has(e.id()));contextSeen.add(e.id());}assert.equal(contextSeen.size,data.facts.length);e.dispose();
console.log(JSON.stringify({passed:true,intervalMilliseconds:PERIOD,uniqueFactsBeforeRepeat:data.facts.length,verified:['immediate first appearance','visible until closed or refreshed','exact five-minute rotation','five-minute cooldown measured from close','new fact on every appearance','reload preserves remaining delay','background resume and BFCache','one card and one timer only','source links and keyboard focus','unavailable storage fallback','context applies at next scheduled appearance without cooldown reset','contextual fact bag stays unique']},null,2));
