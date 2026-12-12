  function initializeVNTTNavigation(app) {
    const VERSION=1,KEY='vntt.navigation.v1';
    const slugs={home:'tong-quan',vntt:'vntt',review:'on-tap',profile:'ca-nhan',settings:'cai-dat'};
    let restoring=false,pending=false,before=null,last=null,gesture=false,gestureEntry=false,scrollTimer=null,restoreTicket=0;
    const clone=value=>JSON.parse(JSON.stringify(value));
    const snapshot=()=>({...app.read(),version:VERSION,scroll:{x:window.scrollX||0,y:window.scrollY||0}});
    // Question changes update the current attempt entry, so Back does not traverse dozens of answers.
    const routeKey=s=>s.view==='vntt'?JSON.stringify([s.view,s.reading.stage,s.reading.period,s.reading.year,s.reading.record,s.reading.mapMode]):s.view==='review'?JSON.stringify([s.view,s.review.screen,s.review.attempt||null]):s.view;
    function url(s){
      const params=new URLSearchParams();
      if(s.view==='vntt'){const r=s.reading;params.set('g',String(r.stage));params.set('p',String(r.period));params.set('year',String(r.year));params.set('record',String(r.record));if(r.mapMode)params.set('map',r.mapMode);}
      if(s.view==='review'){const r=s.review;params.set('mode',r.mode);if(r.screen!=='setup'){params.set('screen',r.screen);if(r.attempt)params.set('attempt',r.attempt);if(r.screen==='session')params.set('q',String(r.question));}else{for(const name of ['stage','period','periods','focus','guided','topic','type','level','style','count','duration'])if(r.filters[name]&&r.filters[name]!=='all')params.set(name,r.filters[name]);}}
      return `${location.pathname}${location.search}#${slugs[s.view]||'vntt'}${params.size?'?'+params:''}`;
    }
    function write(s,kind='replace'){
      const value=clone(s),address=url(value);value.address=address;
      try{const state={...(history.state||{}),vnttNavigation:value};if(kind==='push')history.pushState(state,'',address);else history.replaceState(state,'',address);}catch{}
      try{sessionStorage.setItem(KEY,JSON.stringify(value));}catch{}
      last=value;
    }
    function prepare(){
      if(restoring||pending||before)return;
      before=snapshot();
      if(last&&routeKey(last)!==routeKey(before))before=clone(last);
      write(before);
    }
    function commit(){
      pending=false;if(restoring){before=null;return;}
      const next=snapshot(),previous=before||last;let kind=previous&&routeKey(previous)!==routeKey(next)?'push':'replace';
      if(previous?.view==='review'&&next.view==='review'&&previous.review.attempt===next.review.attempt&&previous.review.screen==='session'&&next.review.screen==='results')kind='replace';
      if(gesture&&kind==='push'){kind=gestureEntry?'replace':'push';gestureEntry=true;}
      write(next,kind);before=null;
    }
    function queue(){if(restoring||pending)return;pending=true;queueMicrotask(commit);}
    function parseLocation(){
      const raw=location.hash.slice(1),[slug,query='']=raw.split('?'),view=Object.keys(slugs).find(key=>slugs[key]===slug);
      if(!view)return null;
      const params=new URLSearchParams(query),base=snapshot();base.view=view;base.scroll={x:0,y:0};base.details=[];
      const integer=(name,fallback)=>{const text=params.get(name);return text!==null&&/^-?\d+$/.test(text)?Number(text):fallback;};
      if(view==='vntt')base.reading=app.normalizeReading({stage:integer('g',null),period:integer('p',null),year:integer('year',null),record:integer('record',null),mapMode:params.get('map')});
      if(view==='review'){
        const screen=['setup','session','results'].includes(params.get('screen'))?params.get('screen'):'setup';
        base.review={screen,mode:params.get('mode')==='exam'?'exam':'practice',attempt:params.get('attempt'),question:integer('q',0),filters:{stage:params.get('stage')||'all',period:params.get('period')||'all',periods:params.get('periods')??undefined,focus:params.get('focus')||'all',guided:params.get('guided')??'1',topic:params.get('topic')||'all',type:params.get('type')||'all',level:params.get('level')||'all',style:params.get('style')||'all',count:params.get('count')||'10',duration:params.get('duration')||'0'}};
      }
      return base;
    }
    function storedLocation(){
      const state=history.state?.vnttNavigation;
      if(state?.version===VERSION&&state.address===location.pathname+location.search+location.hash)return state;
      const parsed=parseLocation();if(parsed)return parsed;
      if(!location.hash){try{const data=JSON.parse(sessionStorage.getItem(KEY)||'null');if(data?.version===VERSION)return data;}catch{}}
      return null;
    }
    function restore(value){
      const ticket=++restoreTicket;restoring=true;pending=false;before=null;
      try{app.restore(value);}catch{app.restore({view:'vntt',reading:app.normalizeReading({})});}
      const normalized=snapshot();normalized.scroll=value?.scroll&&Number.isFinite(value.scroll.x)&&Number.isFinite(value.scroll.y)?value.scroll:{x:0,y:0};
      write(normalized);restoring=false;
      const settle=()=>{if(ticket!==restoreTicket)return;app.restoreDetails?.(value?.layoutVersion===2?value?.details||[]:[]);window.scrollTo?.({left:Math.max(0,normalized.scroll.x),top:Math.max(0,normalized.scroll.y),behavior:'instant'});const settled=snapshot();settled.scroll=normalized.scroll;write(settled);};
      if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>requestAnimationFrame(settle));else queueMicrotask(settle);
    }
    function onTraversal(){const value=storedLocation();if(value)restore(value);}
    try{history.scrollRestoration='manual';}catch{}
    for(const type of ['click','input','change','submit']){
      document.addEventListener(type,event=>{if(event.target?.closest?.('.app-view,[data-view],[data-vntt-page],#vntt-toggle'))prepare();},true);
      document.addEventListener(type,event=>{if(event.target?.closest?.('.app-view,[data-view],[data-vntt-page],#vntt-toggle'))queue();});
    }
    document.addEventListener('toggle',event=>{if(event.target?.closest?.('.app-view'))queue();},true);
    document.addEventListener('pointerdown',event=>{if(event.target?.matches?.('input[type="range"]')){prepare();gesture=true;gestureEntry=false;}},true);
    const endGesture=()=>queueMicrotask(()=>{gesture=false;gestureEntry=false;});window.addEventListener('pointerup',endGesture);window.addEventListener('pointercancel',endGesture);
    document.addEventListener('click',event=>{
      const link=event.target?.closest?.('a[href^="#"]');if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      const id=link.getAttribute('href').slice(1);if(!id||id.includes('?'))return;const target=document.getElementById(id);if(!target)return;
      event.preventDefault();if(!target.matches('a,button,input,select,textarea,summary,[tabindex]'))target.tabIndex=-1;target.focus?.({preventScroll:true});target.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});queue();
    });
    window.addEventListener('popstate',onTraversal);window.addEventListener('hashchange',onTraversal);
    window.addEventListener('scroll',()=>{if(restoring||pending||before)return;clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{if(!restoring&&!pending&&!before)write(snapshot());},140);},{passive:true});
    const storeExit=()=>{if(!restoring)write(snapshot());};window.addEventListener('pagehide',storeExit);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')storeExit();});
    const initial=storedLocation();if(initial)restore(initial);else write(snapshot());
    return {prepare,queue,restore,isRestoring:()=>restoring};
  }
