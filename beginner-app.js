  function initializeBeginnerLearning(){
    const data=JSON.parse(document.getElementById('beginner-content-data').textContent),KEY='vntt.learning.v1';
    const make=(parent,tag,text='',cls='')=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e;};
    const $=id=>document.getElementById(id),lessons=new Map(data.lessons.map(l=>[`${l.stage}:${l.subperiod}`,l]));
    const glossary=new Map(data.glossary.map(t=>[t.id,t]));Object.assign(historicalReview.sources,data.sources||{});
    const validKey=k=>typeof k==='string'&&lessons.has(k);
    let saved={version:1,read:[],last:null},canSave=true,returnTerm=null;
    const validLast=l=>l&&Number.isInteger(l.stage)&&Number.isInteger(l.period)&&lessons.has(`${l.stage}:${l.period}`);
    try{const old=JSON.parse(localStorage.getItem(KEY)||'null');if(old?.version===1){saved.read=[...new Set((old.read||[]).filter(validKey))];saved.last=validLast(old.last)?old.last:null;}}catch{canSave=false;}
    function persist(){try{localStorage.setItem(KEY,JSON.stringify(saved));canSave=true;}catch{canSave=false;}renderStorage();}
    function renderStorage(){const e=$('learning-storage-note');if(e)e.textContent=canSave?'Dấu đã đọc được lưu trên trình duyệt này; đây là tiến độ đọc, không phải đánh giá mức độ hiểu bài.':'Trình duyệt hiện không lưu được tiến độ. Bạn vẫn có thể đọc và ôn tập trong lần mở này.';}
    const descriptions=[
      'Từ dấu tích cư dân tiền sử đến những cộng đồng và nhà nước sơ khai Văn Lang, Âu Lạc.',
      'Tìm hiểu những thế kỷ bị cai trị và các cuộc đấu tranh, quá trình gây dựng quyền tự chủ.',
      'Theo dõi các triều đại, việc xây dựng nhà nước, bảo vệ đất nước và những lần phân chia quyền lực.',
      'Hiểu quá trình thực dân xâm lược và những con đường đấu tranh, vận động giải phóng dân tộc.',
      'Đọc liền mạch từ bảo vệ chính quyền mới đến kháng chiến, đàm phán và thống nhất đất nước.',
      'Tìm hiểu thống nhất Nhà nước, tái thiết, Đổi mới và quá trình mở rộng quan hệ đối ngoại.'
    ];
    const allOrder=periods.flatMap((p,stage)=>p.subperiods.map((_,period)=>({stage,period})));
    function activateHome(focus=false){navigation?.prepare();navigationActivateView('home');renderHome();dismissSidebar();if(focus)$('learning-home-title').focus({preventScroll:true});$('main-content').scrollIntoView({block:'start',behavior:'smooth'});navigation?.queue();}
    function openLesson(stage,position,year=null){
      const sp=periods[stage]?.subperiods[position];if(!sp)return;
      navigation?.prepare();const y=Number.isInteger(year)&&year>=sp.start&&year<=(sp.end??currentYear)?year:Math.max(periods[stage].min,sp.start);
      showPage(stage);renderSelection(stage,recordIndexForYear(periods[stage].records,y,sp),y,sp);dismissSidebar();
      timelineStates[stage].root.querySelector('.period-overview').scrollIntoView({block:'start',behavior:'smooth'});navigation?.queue();
    }
    function renderHome(){
      const grid=$('learning-stage-grid');grid.replaceChildren();
      periods.forEach((stage,index)=>{
        const article=make(grid,'article','','learning-stage-card');make(article,'p',`GIAI ĐOẠN ${index+1} / ${periods.length}`,'reading-eyebrow');make(article,'h4',stage.title.replace(/\s*\([^)]*\)\s*$/,''));const dates=stage.title.match(/\(([^)]+)\)\s*$/);if(dates)make(article,'p',dates[1],'learning-stage-dates');make(article,'p',descriptions[index]);
        const complete=stage.subperiods.filter((_,i)=>saved.read.includes(`${index}:${i}`)).length;make(article,'p',`${stage.subperiods.length} thời kỳ · Đã đánh dấu đọc ${complete}/${stage.subperiods.length}`,'reading-meta');
        const progress=make(article,'progress');progress.max=stage.subperiods.length;progress.value=complete;progress.setAttribute('aria-label',`Đã đánh dấu đọc ${complete}/${stage.subperiods.length} thời kỳ của giai đoạn ${index+1}`);const b=make(article,'button','Xem các thời kỳ','rv-secondary');b.type='button';b.setAttribute('aria-label',`Khám phá giai đoạn ${index+1}: ${stage.title}`);b.addEventListener('click',()=>{openLesson(index,0);const picker=$('editorial-period-picker-'+index);if(picker){picker.open=true;const summary=picker.querySelector('summary');summary.focus({preventScroll:true});picker.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});navigation?.queue();}});
      });
      $('learning-progress').textContent=`Đã đánh dấu đọc ${saved.read.length} / ${allOrder.length} thời kỳ`;
      const resume=$('learning-resume');resume.hidden=!saved.last;resume.classList.toggle('rv-primary',Boolean(saved.last));resume.classList.toggle('rv-secondary',!saved.last);$('learning-start').classList.toggle('rv-primary',!saved.last);$('learning-start').classList.toggle('rv-secondary',Boolean(saved.last));if(saved.last)resume.textContent=`Tiếp tục: ${periods[saved.last.stage].subperiods[saved.last.period].name}`;renderStorage();
    }
    $('learning-start').addEventListener('click',()=>openLesson(0,0));$('learning-resume').addEventListener('click',()=>{if(saved.last)openLesson(saved.last.stage,saved.last.period,saved.last.year);});
    $('go-overview').addEventListener('click',()=>activateHome(true));
    for(const b of otherButtons.filter(b=>b.dataset.view==='home'))b.addEventListener('click',renderHome);
    const dialog=make(document.body,'dialog','','learning-term-dialog');dialog.id='learning-term-dialog';dialog.setAttribute('aria-labelledby','learning-term-title');
    const close=make(dialog,'button','Đóng','rv-secondary');close.type='button';close.setAttribute('aria-label','Đóng giải nghĩa');
    const termTitle=make(dialog,'h2');termTitle.id='learning-term-title';const definition=make(dialog,'p','','learning-term-definition');const references=make(dialog,'details');make(references,'summary','Nguồn tham khảo');const links=make(references,'ul');
    function closeTerm(){if(!dialog.open)return;if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');if(returnTerm?.isConnected&&!returnTerm.closest('[hidden]'))returnTerm.focus({preventScroll:true});}
    close.addEventListener('click',closeTerm);dialog.addEventListener('cancel',e=>{e.preventDefault();closeTerm();});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeTerm();}});window.addEventListener('popstate',closeTerm);
    function openTerm(id,origin){const term=glossary.get(id);if(!term)return;returnTerm=origin;termTitle.textContent=term.term;definition.textContent=term.definition;links.replaceChildren();references.open=false;
      for(const id of term.sourceIds||[]){const ref=historicalReview.sources[id];if(!ref)continue;const li=make(links,'li'),a=make(li,'a',ref.title);a.href=ref.url;a.target='_blank';a.rel='noopener noreferrer';}
      references.hidden=!links.children.length;if(!dialog.open){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');}close.focus({preventScroll:true});
    }
    for(const term of data.glossary){const b=make($('learning-glossary-index'),'button',term.term,'learning-glossary-term');b.type='button';b.addEventListener('click',()=>openTerm(term.id,b));}
    const escaped=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),aliases=[];
    for(const term of data.glossary)for(const a of [term.term,...(term.aliases||[])])if(a.length>2)aliases.push({word:a,id:term.id});aliases.sort((a,b)=>b.word.length-a.word.length);
    const aliasLookup=new Map(aliases.map(a=>[a.word.toLocaleLowerCase('vi-VN'),a.id]));
    const pattern=new RegExp(`(?<![\\p{L}\\p{N}])(?:${aliases.map(a=>escaped(a.word)).join('|')})(?![\\p{L}\\p{N}])`,'giu');
    function annotate(root){
      const seen=new Set([...root.querySelectorAll('[data-glossary-id]')].map(e=>e.dataset.glossaryId));
      const selector='.lookup-description,.period-context-text,.period-government-text,.period-life-text,.detail-event,.event-context-text,.event-result-text,.period-people-list span';
      for(const p of root.querySelectorAll(selector)){
        const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('button,a,summary')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}),texts=[];while(walker.nextNode())texts.push(walker.currentNode);
        for(const node of texts){pattern.lastIndex=0;const text=node.textContent,matches=[...text.matchAll(pattern)].filter(m=>!seen.has(aliasLookup.get(m[0].toLocaleLowerCase('vi-VN'))));if(!matches.length)continue;
          const fragment=document.createDocumentFragment();let offset=0;
          for(const m of matches){const id=aliasLookup.get(m[0].toLocaleLowerCase('vi-VN'));if(seen.has(id))continue;fragment.append(document.createTextNode(text.slice(offset,m.index)));const b=make(fragment,'button',m[0],'learning-glossary-term');b.type='button';b.dataset.glossaryId=id;b.setAttribute('aria-label',`Giải nghĩa: ${m[0]}`);b.addEventListener('click',()=>openTerm(id,b));offset=m.index+m[0].length;seen.add(id);}
          fragment.append(document.createTextNode(text.slice(offset)));node.replaceWith(fragment);
        }
      }
    }
    const goals=new Map();
    timelineStates.forEach((state,index)=>{
      const goal=make(document.createDocumentFragment(),'div','','learning-lesson-goal');state.root.querySelector('.lookup-major').after(goal);goals.set(index,goal);
      const jump=make(document.createDocumentFragment(),'a','Ba ý cần nhớ');jump.href='#learning-takeaways';state.root.querySelector('.chapter-jumps').append(jump);
    });
    const takeaways=make(document.createDocumentFragment(),'section','','learning-takeaways');takeaways.id='learning-takeaways';takeaways.setAttribute('aria-labelledby','learning-takeaways-title');$('period-outcome-text').after(takeaways);
    const eyebrow=make(takeaways,'p','DỪNG LẠI MỘT CHÚT ĐỂ GHI NHỚ','reading-eyebrow');const takeawayTitle=make(takeaways,'h4','Ba ý cần nhớ');takeawayTitle.id='learning-takeaways-title';const list=make(takeaways,'ul');const actions=make(takeaways,'div','','learning-lesson-actions');
      const review=make(actions,'button','','rv-primary');review.type='button';const mark=make(actions,'button','','rv-secondary');mark.type='button';const next=make(actions,'button','Bài tiếp theo','rv-secondary');next.type='button';const lessonScope=make(takeaways,'p','','reading-meta');
    const teaching=initializeTeacherGuidance();
    const current=()=>{const state=timelineStates[currentPage],period=periods[currentPage].subperiods.indexOf(state.mapSubperiod);return {stage:currentPage,period,state,key:`${currentPage}:${period}`};};
    review.addEventListener('click',()=>{const c=current();navigation?.prepare();navigationActivateView('review');reviewApp.openLesson(c.stage,c.period);navigation?.queue();});
    mark.addEventListener('click',()=>{const c=current();saved.read=saved.read.includes(c.key)?saved.read.filter(k=>k!==c.key):[...saved.read,c.key];persist();refreshCurrent();});
    next.addEventListener('click',()=>{const c=current(),position=allOrder.findIndex(l=>l.stage===c.stage&&l.period===c.period),item=allOrder[position+1];if(item)openLesson(item.stage,item.period);else activateHome(true);});
    function refreshCurrent(){const c=current(),lesson=lessons.get(c.key);if(!lesson)return;
      list.replaceChildren();for(const takeaway of lesson.takeaways)make(list,'li',takeaway.text);
      const count=Math.min(5,reviewApp.countForLesson(c.stage,c.period));review.textContent=count?`Ôn bài này (${count} câu)`:'Chọn bài ôn liên quan';review.disabled=!count;
      mark.textContent=saved.read.includes(c.key)?'Đã đánh dấu đọc':'Đánh dấu đã đọc';mark.setAttribute('aria-pressed',String(saved.read.includes(c.key)));
      const last=allOrder.at(-1);next.textContent=c.stage===last.stage&&c.period===last.period?'Về trang tổng quan':'Bài tiếp theo';lessonScope.textContent=`Đang học: ${periods[c.stage].subperiods[c.period].name}. Lượt ôn chỉ lấy câu hỏi của thời kỳ này.`;
    }
    function onSelection(index,subperiod,remember=true){
      const state=timelineStates[index],period=periods[index].subperiods.indexOf(subperiod),lesson=lessons.get(`${index}:${period}`);if(!lesson)return;
      const entry=subperiodReading.entries.find(e=>e.stage===index&&e.subperiod===period),words=[entry?.context,entry?.government,entry?.life,entry?.outcome].filter(Boolean).join(' ').split(/\s+/).length;
      const goal=goals.get(index);goal.replaceChildren();make(goal,'p',`Bài ${allOrder.findIndex(l=>l.stage===index&&l.period===period)+1} / ${allOrder.length} · Đọc cơ bản khoảng ${Math.max(3,Math.ceil(words/140))} phút`,'reading-meta');make(goal,'p','Đọc xong, bạn sẽ '+lesson.goal.replace(/^[Đđ]ọc xong,?\s*(bạn)?\s*(sẽ)?\s*/,'').replace(/^[A-ZÀ-Ỹ]/,c=>c.toLowerCase()));
      annotate(state.root);teaching.render(index,period);if(index===currentPage)refreshCurrent();
      if(remember&&index===currentPage&&!$('view-vntt').hidden&&!navigation?.isRestoring()){saved.last={stage:index,period,year:state.mapYear};persist();}
      paintMap();
    }
    // Keep advanced map controls available without placing them before the first map.
    const choices=make(document.createDocumentFragment(),'details','','learning-map-tools');choices.id='learning-map-tools';make(choices,'summary','Mở chế độ bản đồ chi tiết');$('atlas-options').append(choices);const toolBody=make(choices,'div','','learning-map-tools-body');
    for(const node of [document.querySelector('.map-viewbar'),document.querySelector('.atlas-vn-administration'),document.querySelector('.atlas-layer-options'),document.querySelector('.atlas-extents'),$('atlas-data-status'),$('territory-timeline'),$('administration-panel')])if(node)toolBody.append(node);
    const hint=make(document.createDocumentFragment(),'p','Chế độ cơ bản ưu tiên lãnh thổ, biển và các quần đảo chính. Mở chi tiết để xem địa giới, địa hình, tra cứu địa danh và các mốc tư liệu.','learning-map-hint');choices.before(hint);
    const metadata=make(document.createDocumentFragment(),'details','','learning-map-sources');metadata.id='learning-map-sources';make(metadata,'summary','Tra cứu địa danh, dữ liệu và nguồn bản đồ');$('territory-area').after(metadata);const metadataBody=make(metadata,'div');
    for(const node of [document.querySelector('.atlas-feature-panel'),document.querySelector('.atlas-neighbor-area'),document.querySelector('.atlas-source-panel'),$('administration-units'),$('territory-source-panel'),document.querySelector('.administration-coverage'),document.querySelector('.territory-coverage'),document.querySelector('.territory-policy')])if(node)metadataBody.append(node);
    const mapBadge=make($('map'),'p','','learning-map-badge');mapBadge.id='learning-map-badge';mapBadge.setAttribute('aria-live','polite');
    function paintMap(){
      const detailed=choices.open;$('map').classList.toggle('learning-map-basic',!detailed);
      for(const node of territorySvg.querySelectorAll('.admin-shape,.atlas-neighbor-unit')){const target=node.matches('.admin-shape')?node:node.closest('[role="button"]');if(target)target.setAttribute('tabindex',detailed?'0':'-1');}
      const state=timelineStates[currentPage];if(!state)return;const year=state.mapYear,admin=administrationAt(year),territory=mapModeAt(year)==='territory'?territoryAt(year):null,hasAdmin=administrationHasGeometry(admin);
      mapBadge.textContent=hasAdmin?`Địa giới theo mốc ${yearText(year)}`:territory?`${territory.kind==='estimate'?'Phục dựng ước tính':'Lãnh thổ theo mốc'} · ${yearText(year)}`:`Địa lý tham chiếu · Chưa có ranh giới lịch sử ${yearText(year)}`;
      if(choices.open)metadata.open=true;applyTerritoryView();
    }
    choices.addEventListener('toggle',paintMap);
    for(let index=0;index<periods.length;index++)onSelection(index,timelineStates[index].mapSubperiod,false);
    renderHome();paintMap();navigationActivateView('home');
    return {onSelection,onPage(index){onSelection(index,timelineStates[index].mapSubperiod);},paintMap,renderHome,showHome:activateHome,getState:()=>({mapDetail:choices.open}),restoreState(value={}){choices.open=Boolean(value.mapDetail);paintMap();},getFactContext(){if($('view-vntt').hidden)return null;const sp=timelineStates[currentPage].mapSubperiod;return {stage:currentPage,from:sp.start,to:sp.end??currentYear};}};
  }
