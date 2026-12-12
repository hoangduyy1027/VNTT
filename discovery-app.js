  function initializeHistoricalDiscoveries(app) {
    const data=JSON.parse(document.getElementById('historical-facts-data').textContent),facts=data.facts;
    const topics={people:'Con người',events:'Sự kiện',culture:'Văn hóa và nghệ thuật',science:'Khoa học và kỹ thuật',government:'Nhà nước và tổ chức',diplomacy:'Giao lưu và đối ngoại',society:'Đời sống xã hội',places:'Di tích và địa điểm'};
    const widgets=new Map();
    const make=(p,t,text='',className='')=>{const e=document.createElement(t);if(text)e.textContent=text;if(className)e.className=className;p.append(e);return e;};
    const button=(p,text,fn)=>{const b=make(p,'button',text,'discovery-button');b.type='button';b.addEventListener('click',fn);return b;};
    function card(parent,fact,heading='h4'){
      const article=make(parent,'article','','discovery-card');article.dataset.factId=fact.id;
      const meta=make(article,'p','','discovery-meta');make(meta,'span',fact.region==='vn'?'VIỆT NAM':'THẾ GIỚI','discovery-region');make(meta,'span',topics[fact.topic]);
      make(article,heading,fact.title);make(article,'p',fact.dateLabel,'discovery-date');make(article,'p',fact.text,'discovery-text');
      const source=make(article,'details','','discovery-source');make(source,'summary','Nguồn và đọc thêm');const list=make(source,'ul');
      for(const id of fact.sourceIds){const ref=app.sources[id];if(!ref)continue;const li=make(list,'li'),link=make(li,'a',ref.title);link.href=ref.url;link.target='_blank';link.rel='noopener noreferrer';make(li,'span',ref.publisher);}
      return article;
    }
    function filterFacts(widget){const s=widget.state,query=s.search.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().trim();return facts.filter(f=>(s.region==='all'||f.region===s.region)&&(s.stage==='all'||f.stage===Number(s.stage))&&(s.topic==='all'||f.topic===s.topic)&&(!s.related||widget.context.stage===null||(f.stage===widget.context.stage&&(!Number.isFinite(widget.context.from)||f.from<=widget.context.to&&f.to>=widget.context.from)))&&(!query||`${f.title} ${f.text} ${f.dateLabel}`.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().includes(query)));}
    function showCollection(widget){
      const filtered=filterFacts(widget),hash=text=>{let value=widget.state.seed;for(const char of text)value=(Math.imul(value,31)+char.charCodeAt(0))|0;return value>>>0;};
      let list;
      if(widget.state.order==='time')list=[...filtered].sort((a,b)=>a.from-b.from);
      else{const buckets=new Map();for(const f of [...filtered].sort((a,b)=>hash(a.id)-hash(b.id))){const key=`${f.stage}:${f.region}`;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(f);}const keys=[];for(const pass of [0,1])for(let stage=0;stage<6;stage++){const key=`${stage}:${(stage+pass)%2?'world':'vn'}`;if(buckets.has(key))keys.push(key);}list=[];while(keys.some(k=>buckets.get(k).length))for(const key of keys)if(buckets.get(key).length)list.push(buckets.get(key).shift());}widget.results.replaceChildren();
      widget.related.setAttribute('aria-pressed',String(widget.state.related));for(const b of widget.chips.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.topic===widget.state.topic));
      widget.status.textContent=list.length?`${list.length} chi tiết phù hợp · Đang hiển thị ${Math.min(list.length,widget.state.limit)} chi tiết.`:'Chưa tìm thấy chi tiết phù hợp. Hãy thử từ khóa hoặc phạm vi khác.';
      for(const fact of list.slice(0,widget.state.limit))card(widget.results,fact,'h4');
      widget.more.hidden=widget.state.limit>=list.length;widget.more.textContent=`Xem thêm ${Math.min(8,list.length-widget.state.limit)} chi tiết`;
    }
    function mount(host,context){
      host.hidden=!facts.length;if(!facts.length)return null;
      host.classList.add('discovery-panel');host.replaceChildren();
      make(host,'p','ĐỌC THÊM KHI BẠN MUỐN','discovery-eyebrow');make(host,'h3','Bạn có biết?');
      make(host,'p','Tìm và đọc lại các chi tiết về con người, sự kiện, văn hóa và đời sống của Việt Nam và thế giới.','discovery-intro');
      const widget={host,context,state:{search:'',region:'all',stage:'all',topic:'all',order:'mixed',seed:Math.floor(Math.random()*2147483647),related:false,limit:8,open:false}};
      widget.library=make(host,'details','','discovery-library');make(widget.library,'summary',`Khám phá ${facts.length} chuyện nhỏ trong lịch sử`);
      const body=make(widget.library,'div','','discovery-library-body'),fields=make(body,'div','','discovery-filters');widget.controls={};
      const label=make(fields,'label');make(label,'span','Từ khóa');const search=make(label,'input');search.type='search';search.placeholder='Nhân vật, địa điểm, sự kiện…';search.autocomplete='off';widget.controls.search=search;
      for(const [name,title,choices] of [['region','Phạm vi',[['all','Việt Nam và thế giới'],['vn','Việt Nam'],['world','Thế giới']]],['stage','Giai đoạn',[['all','Tất cả thời kỳ'],...app.stages.map((s,i)=>[String(i),s.title])]],['topic','Chủ đề',[['all','Tất cả chủ đề'],...Object.entries(topics)]]]){const label=make(fields,'label');make(label,'span',title);const select=make(label,'select');for(const [value,text]of choices)make(select,'option',text).value=value;widget.controls[name]=select;}
      const extras=make(body,'div','','discovery-context-actions');widget.related=button(extras,'Theo phạm vi đang học',()=>{widget.state.related=!widget.state.related;if(widget.state.related&&widget.context.stage!==null){widget.state.stage=String(widget.context.stage);widget.controls.stage.value=widget.state.stage;}widget.state.limit=8;showCollection(widget);});widget.related.setAttribute('aria-pressed','false');widget.related.disabled=widget.context.stage===null;
      const orderLabel=make(extras,'label');make(orderLabel,'span','Sắp xếp');const order=make(orderLabel,'select');for(const [value,label] of [['mixed','Đa dạng chủ đề'],['time','Theo thời gian']])make(order,'option',label).value=value;widget.controls.order=order;
      widget.chips=make(body,'div','','discovery-topic-chips');widget.chips.setAttribute('role','group');widget.chips.setAttribute('aria-label','Chọn nhanh chủ đề');for(const [topic,label] of [['all','Tất cả'],...Object.entries(topics)]){const b=button(widget.chips,label,()=>{widget.state.topic=topic;widget.controls.topic.value=topic;widget.state.limit=8;showCollection(widget);});b.dataset.topic=topic;b.setAttribute('aria-pressed',String(topic==='all'));}
      widget.status=make(body,'p' ,'','discovery-status');widget.status.setAttribute('role','status');widget.status.setAttribute('aria-live','polite');widget.results=make(body,'div','','discovery-results');
      const actions=make(body,'div','','discovery-actions');widget.more=button(actions,'Xem thêm',()=>{widget.state.limit+=8;showCollection(widget);});button(actions,'Xóa bộ lọc',()=>{for(const key of ['search','region','stage','topic']){widget.state[key]=key==='search'?'':'all';widget.controls[key].value=widget.state[key];}widget.state.related=false;widget.state.limit=8;showCollection(widget);});button(actions,'Đổi chuyện gợi ý',()=>{widget.state.seed=Math.floor(Math.random()*2147483647);widget.state.order='mixed';widget.controls.order.value='mixed';widget.state.limit=8;showCollection(widget);});
      for(const [key,node]of Object.entries(widget.controls))node.addEventListener(key==='search'?'input':'change',()=>{widget.state[key]=node.value;if(key==='stage')widget.state.related=false;widget.state.limit=8;showCollection(widget);});
      widget.library.addEventListener('toggle',()=>{widget.state.open=widget.library.open;if(widget.library.open&&!widget.results.childElementCount)showCollection(widget);});
      widgets.set(host.id,widget);return widget;
    }
    function setContext(host,context={}){
      if(!host)return;const normalized={stage:Number.isInteger(context.stage)&&context.stage>=0&&context.stage<6?context.stage:null,from:context.from,to:context.to};
      let widget=widgets.get(host.id);if(!widget||widget.host!==host||!host.contains(widget.library))widget=mount(host,normalized);
      if(widget){widget.context=normalized;widget.related.disabled=normalized.stage===null;if(widget.state.related){widget.state.related=normalized.stage!==null;widget.state.stage=normalized.stage===null?'all':String(normalized.stage);widget.controls.stage.value=widget.state.stage;}if(widget.library.open)showCollection(widget);}
    }
    function getState(){return [...widgets.entries()].filter(([,w])=>w.host.isConnected).map(([id,w])=>({id,...w.state,open:w.library.open}));}
    function restoreState(states=[]){
      if(!Array.isArray(states))return;for(const value of states){const w=widgets.get(value?.id);if(!w)continue;
        for(const key of ['region','stage','topic'])if([...w.controls[key].options].some(o=>o.value===value[key])){w.state[key]=value[key];w.controls[key].value=value[key];}
        w.state.order=['mixed','time'].includes(value.order)?value.order:'mixed';w.controls.order.value=w.state.order;w.state.seed=Number.isInteger(value.seed)?value.seed:w.state.seed;w.state.related=Boolean(value.related)&&w.context.stage!==null;
        w.state.search=typeof value.search==='string'?value.search.slice(0,200):'';w.controls.search.value=w.state.search;w.state.limit=Number.isInteger(value.limit)?Math.max(8,Math.min(facts.length,value.limit)):8;w.state.open=Boolean(value.open);w.library.open=w.state.open;if(w.state.open)showCollection(w);
      }
    }
    return {setContext,getState,restoreState};
  }
