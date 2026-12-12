  function initializeHistoricalFactToast(app) {
    const ID='history-fact-toast',KEY='vntt.fact-toast.v1',PERIOD=5*60*1000;
    const facts=app.facts.filter(f=>typeof f.id==='string'&&f.title&&f.text),byId=new Map(facts.map(f=>[f.id,f])),ids=[...byId.keys()];
    if(!ids.length||document.getElementById(ID))return null;
    const topics={people:'Con người',events:'Sự kiện',culture:'Văn hóa và nghệ thuật',science:'Khoa học và kỹ thuật',government:'Nhà nước và tổ chức',diplomacy:'Giao lưu và đối ngoại',society:'Đời sống xã hội',places:'Di tích và địa điểm'};
    const make=(parent,tag,text='',className='')=>{const node=document.createElement(tag);if(text)node.textContent=text;if(className)node.className=className;parent.append(node);return node;};
    const shuffle=values=>{const result=[...values];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;};
    let state=null,timer=null,disposed=false,returnFocus=document.activeElement;
    try{
      const stored=JSON.parse(sessionStorage.getItem(KEY)||'null');
      if(stored?.version===1&&byId.has(stored.currentId)&&typeof stored.visible==='boolean'&&Number.isFinite(stored.dueAt)&&Array.isArray(stored.remaining)){
        const known=new Set(Array.isArray(stored.knownIds)?stored.knownIds:Array.isArray(app.previousIds)?app.previousIds:ids),remaining=[...new Set(stored.remaining.filter(id=>byId.has(id)&&id!==stored.currentId))],added=ids.filter(id=>!known.has(id)&&id!==stored.currentId);
        state={version:1,currentId:stored.currentId,visible:stored.visible,dueAt:Math.min(stored.dueAt,Date.now()+PERIOD),remaining:added.length?shuffle([...new Set([...remaining,...added])]):remaining,knownIds:[...ids],recentIds:(Array.isArray(stored.recentIds)?stored.recentIds:[stored.currentId]).filter(id=>byId.has(id)).slice(-8)};
      }
    }catch{}
    function nextFact(){
      if(!state.remaining.length)state.remaining=shuffle(ids);
      const context=app.context?.(),eligible=id=>id!==state.currentId||ids.length===1;
      let candidates=context?state.remaining.filter(id=>{const f=byId.get(id);return eligible(id)&&f.stage===context.stage&&f.from<=context.to&&f.to>=context.from;}):[];
      if(!candidates.length&&context)candidates=state.remaining.filter(id=>eligible(id)&&byId.get(id).stage===context.stage);
      if(!candidates.length)candidates=state.remaining.filter(eligible);
      const recent=state.recentIds.map(id=>byId.get(id)).filter(Boolean),last=recent.at(-1);let best=candidates[0],score=Infinity;
      for(const id of candidates){const f=byId.get(id),value=Number(f.region===last?.region)*3+Number(f.topic===last?.topic)*4+recent.slice(-4).filter(r=>r.topic===f.topic).length;if(value<score){best=id;score=value;}}
      state.currentId=state.remaining.splice(state.remaining.indexOf(best),1)[0];state.recentIds=[...state.recentIds,state.currentId].slice(-8);
    }
    if(!state){state={version:1,currentId:null,visible:true,dueAt:Date.now()+PERIOD,remaining:[],knownIds:[...ids],recentIds:[]};nextFact();}
    const persist=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(state));}catch{}};
    const toast=make(document.body,'aside','','fact-toast');toast.id=ID;toast.hidden=true;toast.dataset.expanded='false';toast.setAttribute('aria-labelledby','history-fact-toast-title');
    const header=make(toast,'div','','fact-toast-header');make(header,'p','BẠN CÓ BIẾT?','fact-toast-eyebrow');
    const closeButton=make(header,'button','×','fact-toast-close');closeButton.id='history-fact-toast-close';closeButton.type='button';closeButton.setAttribute('aria-label','Đóng gợi ý; gợi ý khác sẽ hiện sau 5 phút');closeButton.title='Đóng trong 5 phút';
    const body=make(toast,'div','','fact-toast-body'),meta=make(body,'p','','fact-toast-meta'),title=make(body,'h3');title.id='history-fact-toast-title';
    const date=make(body,'p','','fact-toast-date'),text=make(body,'p','','fact-toast-text');text.id='history-fact-toast-text';
    const expand=make(body,'button','Đọc thêm','fact-toast-expand');expand.type='button';expand.setAttribute('aria-expanded','false');expand.setAttribute('aria-controls',text.id);
    expand.addEventListener('click',()=>{const open=toast.dataset.expanded!=='true';toast.dataset.expanded=String(open);expand.setAttribute('aria-expanded',String(open));expand.textContent=open?'Thu gọn':'Đọc thêm';});
    const source=make(body,'details','','fact-toast-source');make(source,'summary','Nguồn và đọc thêm');const sourceList=make(source,'ul');
    const next=make(body,'button','Chuyện khác','fact-toast-next');next.type='button';next.addEventListener('click',()=>{if(disposed||!state.visible||app.suppressed?.())return;const expanded=toast.dataset.expanded==='true';nextFact();state.dueAt=Date.now()+PERIOD;persist();render();if(expanded){toast.dataset.expanded='true';expand.textContent='Thu gọn';expand.setAttribute('aria-expanded','true');}schedule();});
    make(toast,'p','Mỗi chi tiết đều có nguồn để bạn đọc và đối chiếu thêm.','fact-toast-footer');
    const announcement=make(document.body,'p','','fact-toast-announcement');announcement.setAttribute('role','status');announcement.setAttribute('aria-live','polite');
    function syncVisibility(){toast.hidden=!state.visible||app.enabled?.()===false||Boolean(app.suppressed?.());if(toast.hidden)announcement.textContent='';}
    function render(){
      const fact=byId.get(state.currentId),focusedInside=toast.contains(document.activeElement);
      meta.textContent=`${fact.region==='vn'?'Việt Nam':'Thế giới'} · ${topics[fact.topic]||'Lịch sử'}`;title.textContent=fact.title;date.textContent=fact.dateLabel;text.textContent=fact.text;toast.dataset.factId=fact.id;
      toast.dataset.expanded='false';expand.textContent='Đọc thêm';expand.setAttribute('aria-expanded','false');source.open=false;sourceList.replaceChildren();for(const id of fact.sourceIds){const ref=app.sources[id];if(!ref)continue;const item=make(sourceList,'li'),link=make(item,'a',ref.title);link.href=ref.url;link.target='_blank';link.rel='noopener noreferrer';make(item,'span',ref.publisher);}
      syncVisibility();toast.scrollTop=0;
      if(!toast.hidden){announcement.textContent=`Bạn có biết? ${fact.title}`;if(focusedInside&&!toast.contains(document.activeElement))closeButton.focus({preventScroll:true});}
    }
    function schedule(){clearTimeout(timer);timer=null;if(disposed||document.visibilityState==='hidden')return;timer=setTimeout(tick,Math.max(0,state.dueAt-Date.now()));}
    function tick(){
      if(disposed)return;
      if(Date.now()>=state.dueAt){nextFact();state.visible=true;state.dueAt=Date.now()+PERIOD;persist();render();}
      schedule();
    }
    function close(){
      if(disposed||!state.visible)return;
      const restoreFocus=toast.contains(document.activeElement);state.visible=false;state.dueAt=Date.now()+PERIOD;toast.hidden=true;persist();schedule();announcement.textContent='Đã ẩn gợi ý. Gợi ý khác sẽ hiện sau 5 phút.';
      if(restoreFocus&&returnFocus?.isConnected&&!returnFocus.closest('[hidden]'))returnFocus.focus?.({preventScroll:true});
    }
    const onFocus=event=>{if(!toast.contains(event.target))returnFocus=event.target;};
    const onVisibility=()=>{if(document.visibilityState==='hidden'){clearTimeout(timer);timer=null;}else tick();};
    const onPageHide=()=>{clearTimeout(timer);timer=null;persist();};
    const onPageShow=()=>{if(document.visibilityState!=='hidden')tick();};
    closeButton.addEventListener('click',close);toast.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}});
    document.addEventListener('vntt:preferences',syncVisibility);document.addEventListener('focusin',onFocus);document.addEventListener('visibilitychange',onVisibility);window.addEventListener('pagehide',onPageHide);window.addEventListener('pageshow',onPageShow);
    const observer=typeof MutationObserver==='function'?new MutationObserver(syncVisibility):null;
    for(const id of ['view-review','review-session','site-layout','media-dialog','learning-term-dialog']){const target=document.getElementById(id);if(target)observer?.observe(target,{attributes:true,attributeFilter:['hidden','class','open']});}
    persist();if(Date.now()>=state.dueAt)tick();else{render();schedule();}
    return {destroy(){disposed=true;clearTimeout(timer);observer?.disconnect();toast.remove();announcement.remove();document.removeEventListener('vntt:preferences',syncVisibility);document.removeEventListener('focusin',onFocus);document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('pagehide',onPageHide);window.removeEventListener('pageshow',onPageShow);}};
  }
