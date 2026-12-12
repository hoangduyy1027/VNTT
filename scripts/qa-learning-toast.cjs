const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require(process.env.VNTT_QA_JSDOM||'jsdom');
const repo=require('node:path').resolve(__dirname,'..'),code=fs.readFileSync(repo+'/fact-toast.js','utf8'),data=JSON.parse(fs.readFileSync(repo+'/historical-facts.json','utf8'));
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
 d.querySelector('input').focus();w.__app={facts:options.facts??data.facts,sources,context:options.context,previousIds:data.previousFactIds,suppressed:options.suppressed};w.eval(code+'\nwindow.__controller=initializeHistoricalFactToast(window.__app);');
 const toast=()=>d.getElementById('history-fact-toast'),id=()=>toast()?.dataset.factId,read=()=>JSON.parse(w.sessionStorage.getItem(KEY));
 function advance(ms){const end=now+ms;let count=0;while(true){const entry=[...tasks.entries()].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!entry)break;assert.ok(++count<1000,'timer loop');const [key,t]=entry;tasks.delete(key);now=t.at;t.fn();}now=end;}
 return {w,d,tasks,toast,id,read,now:()=>now,advance,close(){d.getElementById('history-fact-toast-close')?.click()},visibility(value){hidden=value;d.dispatchEvent(new w.Event('visibilitychange'))},reloadState:()=>w.sessionStorage.getItem(KEY),dispose(){w.__controller?.destroy();assert.deepEqual(errors,[]);dom.window.close()}};
}


let e=create();e.toast().querySelector('.fact-toast-expand').click();const first=e.id();e.advance(1000);e.toast().querySelector('.fact-toast-next').click();assert.notEqual(e.id(),first);assert.equal(e.toast().dataset.expanded,'true');assert.equal(e.read().dueAt,e.now()+PERIOD);assert.equal(e.tasks.size,1);const second=e.id();e.advance(PERIOD-1);assert.equal(e.id(),second);e.advance(1);assert.notEqual(e.id(),second);assert.equal(e.toast().dataset.expanded,'false');e.dispose();
// A person upgrading from the 96-story catalog keeps the dismissal delay and unseen old stories.
e=create({facts:data.facts.filter(f=>data.previousFactIds.includes(f.id))});e.advance(12000);e.close();const oldState=JSON.parse(e.reloadState()),now=e.now(),due=oldState.dueAt;delete oldState.knownIds;delete oldState.recentIds;const oldRemaining=[...oldState.remaining];e.dispose();e=create({saved:JSON.stringify(oldState),now});assert.equal(e.toast().hidden,true);assert.equal(e.read().dueAt,due);assert.equal(e.read().currentId,oldState.currentId);assert.ok(oldRemaining.every(id=>e.read().remaining.includes(id)));assert.ok(data.facts.filter(f=>!data.previousFactIds.includes(f.id)).every(f=>e.read().remaining.includes(f.id)));assert.equal(new Set(e.read().remaining).size,e.read().remaining.length);e.advance(PERIOD);assert.equal(e.toast().hidden,false);assert.notEqual(e.id(),oldState.currentId);e.dispose();
let suppressed=true;e=create({suppressed:()=>suppressed});assert.equal(e.toast().hidden,true);const hiddenId=e.id();e.toast().querySelector('.fact-toast-next').click();assert.equal(e.id(),hiddenId);e.dispose();
e=create();const recent=[];for(let i=0;i<8;i++){recent.push(data.facts.find(f=>f.id===e.id()));e.toast().querySelector('.fact-toast-next').click();}assert.equal(new Set(recent.map(f=>f.region)).size,2);assert.ok(new Set(recent.map(f=>f.topic)).size>=4);e.dispose();
const report={passed:true,checkedAt:'2026-12-08',verified:['Manual next changes story immediately, preserves expanded state and gives a fresh five-minute deadline','Automatic rotation returns the card to compact view','96-to-200 catalog migration preserves dismissal cooldown, current story and previously unseen stories','New stories enter the same unique bag without duplicate IDs','Active-review suppression prevents manual story changes','Short sequence includes both regions and at least four topics']};fs.writeFileSync(repo+'/research/2026-12-08/fact-catalog-upgrade-qa.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
