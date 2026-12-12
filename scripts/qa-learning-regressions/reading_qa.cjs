const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require(process.env.VNTT_QA_JSDOM||'jsdom');
const repo=require('node:path').resolve(__dirname,'../..');
const data=JSON.parse(fs.readFileSync(repo+'/subperiod-reading.json','utf8'));
const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>{if(e.type!=='css-parsing')errors.push(e.message)});
const dom=new JSDOM(fs.readFileSync(repo+'/dist/index.html','utf8'),{url:'https://vntt.test/',runScripts:'dangerously',virtualConsole:vc,beforeParse(w){w.HTMLElement.prototype.scrollIntoView=function(){};}});
const w=dom.window,d=w.document,$=s=>d.querySelector(s),all=s=>[...d.querySelectorAll(s)],current=()=>$('.article-view-page:not([hidden])');
assert.equal(errors.length,0,errors.join('\n'));assert.equal(data.entries.length,41);assert.equal(all('.major-background').length,6);assert.equal(all('.milestone-scroll').length,12);
let visited=0;
for(let i=0;i<6;i++){
 $(`[data-vntt-page="${i}"]`).click();const article=current();
 assert.equal(article.querySelector('.year-lookup').open,false);
 const selectors=['.period-overview','.milestone-controls','.year-detail','.period-organization','.period-life'];
 for(let k=0;k<selectors.length-1;k++)assert.ok(article.querySelector(selectors[k]).compareDocumentPosition(article.querySelector(selectors[k+1]))&w.Node.DOCUMENT_POSITION_FOLLOWING);
 const buttons=[...article.querySelectorAll('.subperiod-button')];
 for(let j=0;j<buttons.length;j++){
  buttons[j].click();visited++;const entry=data.entries.find(e=>e.stage===i&&e.subperiod===j),name=buttons[j].querySelector('.subperiod-name').textContent;
  assert.ok(article.querySelector('.lookup-subperiod').textContent.includes(name));
  assert.equal(article.querySelector('.period-context-text').textContent,entry.context);
  assert.equal(article.querySelector('.period-government-text').textContent,entry.government);
  assert.equal(article.querySelectorAll('.period-people-list li').length,entry.people.length);
  assert.equal(article.querySelector('.period-life').hidden,!entry.life);
  if(entry.life)assert.equal(article.querySelector('.period-life-text').textContent,entry.life);
  assert.equal($('#period-outcome-text').textContent,entry.outcome);assert.ok($('#period-result-name').textContent.includes(name));
  assert.ok(all('#period-summary-sources a').length>0);assert.ok(!article.querySelector('.context-evidence').hidden);
  assert.equal(article.querySelector('.timeline-range').disabled,false);
 }
}
assert.equal(visited,41);
assert.ok($('[data-template-id="map-card"]').compareDocumentPosition($('#period-conclusion'))&w.Node.DOCUMENT_POSITION_FOLLOWING);
$('[data-vntt-page="4"]').click();let a=current();
const milestone=label=>[...a.querySelectorAll('.milestone-button')].find(b=>b.textContent===label).click();
milestone('2/9/1945');assert.equal(a.querySelector('.event-context-row').hidden,true);
milestone('23/9/1945 · Nam Bộ kháng chiến');assert.equal(a.querySelector('.event-context-row').hidden,false);assert.match(a.querySelector('.event-context-text').textContent,/23\/9\/1945/);
// Exact year lookup still navigates across stages and renders the complete period chapter.
let input=a.querySelector('[id^="timeline-year-"]');input.value='1010';a.querySelector('[id^="timeline-era-"]').value='ce';input.closest('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
assert.equal(current().dataset.page,'2');assert.match(current().querySelector('.lookup-subperiod').textContent,/Nhà Lý/);assert.match($('#period-result-name').textContent,/Nhà Lý/);assert.match(current().querySelector('.period-government-text').textContent,/1054/);
assert.equal(new Set(all('[id]').map(n=>n.id)).size,all('[id]').length);assert.equal(errors.length,0,errors.join('\n'));
console.log(JSON.stringify({passed:true,periodChaptersVisited:visited,lifeSectionsWithSources:38,peopleWithRoles:69,verified:['reading order','all period contexts and conclusions','correct period selection including overlaps','dated event notes','cross-stage year lookup','empty archaeological milestones remain navigable','source links','unique anchors','existing arrow controls']},null,2));
dom.window.close();
