  // Presentation and accessible navigation only; historical content stays in its source modules.
  function dismissSidebar(){if(window.innerWidth<1100)setSidebar(false);}
  function initializeEditorialInterface(){
    const $=id=>document.getElementById(id),make=(parent,tag,text='',cls='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;parent.append(n);return n;};
    const brand=make(document.createDocumentFragment(),'div','','editorial-brand');make(brand,'strong','VNTT');make(brand,'span','VIETNAM THROUGH TIME');sidebar.querySelector('.sidebar-top').before(brand);
    $('go-first').hidden=true;vnttToggle.textContent=document.getElementById('language-select').value==='en'?'Vietnam Through Time':'Lịch sử Việt Nam';
    pageButtons.forEach((b,i)=>{b.textContent=periods[i].title.replace(/\s*\([^)]*\)\s*$/,'');b.setAttribute('aria-label',`Giai đoạn ${i+1}: ${periods[i].title}`);b.title=periods[i].title;});
    const pickers=[];
    timelineStates.forEach((state,index)=>{
      const panel=state.root.querySelector('.period-navigation');
      const picker=make(document.createDocumentFragment(),'details','','editorial-period-picker');picker.id=`editorial-period-picker-${index}`;panel.before(picker);
      const summary=make(picker,'summary'),label=make(summary,'span','','editorial-picker-label');make(label,'small','THỜI KỲ ĐANG CHỌN');const selected=make(label,'strong');make(summary,'span',`Xem ${periods[index].subperiods.length} thời kỳ`,'editorial-picker-action');picker.append(panel);pickers.push({picker,selected});
      // The quick lookup remains available without preceding every lesson with a full form.
      const lookup=state.root.querySelector('.year-lookup');lookup.open=false;picker.after(lookup);
      panel.addEventListener('click',event=>{if(!event.target.closest('.subperiod-button'))return;picker.open=false;summary.focus({preventScroll:true});});
    });
    const bar=make(document.createDocumentFragment(),'div','','editorial-reading-bar');bar.setAttribute('aria-label','Vị trí trong hành trình học');$('view-vntt').prepend(bar);
    const where=make(bar,'div','','editorial-reading-location'),stageLabel=make(where,'p'),lessonLabel=make(where,'strong');const tools=make(bar,'div','','editorial-reading-tools');
    function focusAndScroll(node){node.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});if(node.matches('h1,h2,h3,h4'))node.setAttribute('tabindex','-1');node.focus({preventScroll:true});}
    const choose=make(tools,'button','Chọn thời kỳ','rv-secondary');choose.type='button';choose.addEventListener('click',()=>{const picker=pickers[currentPage].picker;picker.open=true;focusAndScroll(picker.querySelector('summary'));});
    const remember=make(tools,'button','Ghi nhớ và ôn tập','rv-secondary');remember.type='button';remember.addEventListener('click',()=>focusAndScroll($('learning-takeaways-title')));
    const tracker=$('review-question-grid').parentElement,trackerOptions=make(document.createDocumentFragment(),'details','','editorial-tracker-options');make(trackerOptions,'summary','Danh sách câu hỏi');$('review-question-grid').before(trackerOptions);trackerOptions.append($('review-question-grid'));const trackerHint=tracker.querySelector(':scope > .rv-meta');if(trackerHint)trackerOptions.append(trackerHint);
    let desktop=window.innerWidth>=1100,wideQuiz=window.innerWidth>900,preferred=true;
    try{const value=JSON.parse(localStorage.getItem('vntt.interface.v1')||'null');if(typeof value?.sidebarOpen==='boolean')preferred=value.sidebarOpen;}catch{}
    function savePreference(){if(!desktop)return;preferred=layout.classList.contains('sidebar-open');try{localStorage.setItem('vntt.interface.v1',JSON.stringify({sidebarOpen:preferred}));}catch{}}
    setSidebar(desktop&&preferred);trackerOptions.open=wideQuiz;
    toggle.addEventListener('click',()=>{savePreference();if(!desktop&&layout.classList.contains('sidebar-open'))$('close-sidebar').focus({preventScroll:true});});$('close-sidebar').addEventListener('click',savePreference);
    window.addEventListener('resize',()=>{const next=window.innerWidth>=1100,nextQuiz=window.innerWidth>900;if(next!==desktop){desktop=next;setSidebar(desktop&&preferred);}if(nextQuiz!==wideQuiz){wideQuiz=nextQuiz;trackerOptions.open=wideQuiz;}});
    document.addEventListener('keydown',event=>{if(event.key!=='Tab'||desktop||!layout.classList.contains('sidebar-open'))return;const nodes=[...sidebar.querySelectorAll('button,a,input,select,summary')].filter(n=>!n.disabled&&!n.closest('[hidden]')&&n.getClientRects().length);if(!nodes.length)return;const first=nodes[0],last=nodes.at(-1);if(event.shiftKey&&(document.activeElement===first||!sidebar.contains(document.activeElement))){event.preventDefault();last.focus();}else if(!event.shiftKey&&(document.activeElement===last||!sidebar.contains(document.activeElement))){event.preventDefault();first.focus();}});
    function sync(){
      for(const [index,state] of timelineStates.entries()){const sp=state.mapSubperiod;pickers[index].selected.textContent=sp?.name||'Chọn một thời kỳ';}
      const visible=views.find(v=>!v.hidden);document.body.dataset.currentView=visible?.id.replace('view-','')||'home';
      stageLabel.textContent=`Giai đoạn ${currentPage+1} / ${periods.length}`;lessonLabel.textContent=timelineStates[currentPage].mapSubperiod.name;
      $('view-review').classList.toggle('editorial-session-active',!$('review-session').hidden);
    }
    const observer=new MutationObserver(sync);
    for(const state of timelineStates)observer.observe(state.root.querySelector('.lookup-subperiod'),{childList:true,subtree:true,characterData:true});
    for(const node of [...views,$('review-session')])observer.observe(node,{attributes:true,attributeFilter:['hidden']});
    sync();
  }
