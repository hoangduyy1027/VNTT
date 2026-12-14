  function initializeVNTTReview(app) {
    const data=JSON.parse(document.getElementById('review-bank-data').textContent),bank=data.questions;
    Object.assign(app.sources,data.sources||{});
    const byId = new Map(bank.map(q => [q.id, q]));
    const KEY = 'vntt.review.v1';
    const types = {choice:'Chọn một đáp án',truefalse:'Đúng / sai theo đoạn đọc',order:'Sắp xếp sự kiện',match:'Ghép cặp'};
    const levels={remember:'Ghi nhớ',understand:'Hiểu và phân biệt',apply:'Vận dụng kiến thức'};
    const topics = {events:'Sự kiện và bước chuyển',figures:'Nhân vật và vai trò',government:'Nhà nước và tổ chức',wars:'Kháng chiến và quân sự',diplomacy:'Đối ngoại và hội nhập',society:'Kinh tế, xã hội và văn hóa'};
    const learningSteps={context:'Bối cảnh',developments:'Diễn biến và chuẩn bị',analysis:'Nguyên nhân và ý nghĩa',comparison:'So sánh và phân biệt',synthesis:'Tổng hợp và vận dụng'};
    const studyTracks={
      ww1:{title:'Việt Nam trong Thế chiến I (1914–1918)',periods:[1],goal:'Hiểu chiến tranh ở châu Âu tác động đến một xã hội thuộc địa ra sao, từ huy động con người và nguồn lực đến những chuyển biến kinh tế, xã hội và phong trào yêu nước.',transfer:'Hãy giải thích: vì sao tham gia nỗ lực chiến tranh của Pháp không đồng nghĩa người Việt được trao quyền độc lập?'},
      interwar:{title:'Việt Nam giữa hai cuộc thế chiến (1919–1939)',periods:[1,2],goal:'Nối những thay đổi sau chiến tranh với hoạt động của Nguyễn Ái Quốc, sự hình thành các tổ chức chính trị và sự khác nhau giữa phong trào 1930–1931 với 1936–1939.',transfer:'Hãy so sánh mục tiêu trước mắt, lực lượng và cách đấu tranh của phong trào 1930–1931 với 1936–1939, rồi giải thích vì sao có sự khác biệt.'},
      ww2:{title:'Việt Nam trong Thế chiến II (1939–1945)',periods:[3],goal:'Theo dõi bối cảnh Pháp–Nhật, chuyển hướng nhiệm vụ, xây dựng lực lượng, cao trào kháng Nhật và thời cơ tổng khởi nghĩa; phân biệt giành chính quyền với tuyên bố độc lập.',transfer:'Hãy nối bốn mắt xích: chuẩn bị lực lượng → đảo chính Nhật–Pháp → Nhật đầu hàng Đồng minh → tổng khởi nghĩa. Thời cơ quốc tế và sự chuẩn bị trong nước bổ sung cho nhau thế nào?'}
    };
    const $ = id => document.getElementById(id);
    const make = (parent,tag,text='',className='') => {const e=document.createElement(tag);if(text)e.textContent=text;if(className)e.className=className;parent.append(e);return e;};
    const button = (parent,label,fn,className='rv-secondary') => {const b=make(parent,'button',label,className);b.type='button';b.addEventListener('click',fn);return b;};
    const fmt = n => new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(n);
    const shuffle = a => {const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
    const permutation = (values,ids) => Array.isArray(values)&&values.length===ids.length&&new Set(values).size===ids.length&&values.every(id=>ids.includes(id));
    const object = value => value&&typeof value==='object'&&!Array.isArray(value);
    function validSession(s){
      if(!(s&&typeof s.id==='string'&&['practice','exam'].includes(s.mode)&&Array.isArray(s.ids)&&s.ids.length>0&&s.ids.length<=30&&new Set(s.ids).size===s.ids.length&&s.ids.every(id=>byId.has(id))&&Number.isFinite(s.startedAt)&&(s.deadline===null||Number.isFinite(s.deadline))&&object(s.answers)&&object(s.checked)&&Array.isArray(s.flagged)&&s.flagged.every(id=>s.ids.includes(id))&&object(s.orders)&&object(s.matches)&&Number.isInteger(s.index)&&s.index>=0&&s.index<s.ids.length))return false;
      return s.ids.every(id=>{
        const q=byId.get(id),a=s.answers[id];
        if(q.type==='choice'&&s.choices?.[id]!==undefined&&!permutation(s.choices[id],q.options.map((_,i)=>i)))return false;
        if(q.type==='order'&&!permutation(s.orders[id],q.items.map(item=>item.id)))return false;
        if(q.type==='match'&&!permutation(s.matches[id],q.pairs.map(pair=>pair.id)))return false;
        if(a===undefined)return true;
        if(q.type==='choice')return Number.isInteger(a)&&a>=0&&a<q.options.length;
        if(q.type==='order')return permutation(a,q.items.map(item=>item.id));
        if(!object(a))return false;
        if(q.type==='truefalse')return Object.entries(a).every(([key,value])=>Number.isInteger(Number(key))&&Number(key)>=0&&Number(key)<q.statements.length&&typeof value==='boolean');
        return Object.entries(a).every(([key,value])=>q.pairs.some(pair=>pair.id===key)&&(value===''||q.pairs.some(pair=>pair.id===value)));
      });
    }
    let storageAvailable=true,saved={version:1,attempts:[],wrongIds:[],draft:null};
    try {const data=JSON.parse(localStorage.getItem(KEY)||'null');if(data?.version===1){saved.attempts=Array.isArray(data.attempts)?data.attempts.filter(s=>validSession(s)&&Number.isFinite(s.finishedAt)).slice(0,20):[];saved.wrongIds=Array.isArray(data.wrongIds)?[...new Set(data.wrongIds.filter(id=>byId.has(id)))]:[];saved.draft=validSession(data.draft)&&!data.draft.finishedAt?data.draft:null;}}catch{storageAvailable=false;}
    let mode='practice',session=null,screen='setup',lastTimerMinute=null;
    const announce = text => {$('review-announcement').textContent=text;};
    function persist(){try{localStorage.setItem(KEY,JSON.stringify(saved));storageAvailable=true;}catch{storageAvailable=false;} $('review-storage-note').textContent=storageAvailable?'Kết quả và lượt đang làm được lưu trên trình duyệt này; chưa đồng bộ giữa các thiết bị.':'Trình duyệt hiện không lưu được kết quả. Bạn vẫn có thể làm bài trong lần mở này.';}
    function answerComplete(q,a){
      if(q.type==='choice')return Number.isInteger(a)&&a>=0&&a<q.options.length;
      if(q.type==='truefalse')return a&&typeof a==='object'&&q.statements.every((_,i)=>typeof a[i]==='boolean');
      if(q.type==='order')return Array.isArray(a)&&a.length===q.items.length&&new Set(a).size===a.length&&a.every(id=>q.items.some(item=>item.id===id));
      return a&&typeof a==='object'&&q.pairs.every(pair=>q.pairs.some(item=>item.id===a[pair.id]));
    }
    function grade(q,a){
      let units=1,right=0;
      if(q.type==='choice')right=Number(a===q.answer);
      if(q.type==='truefalse'){units=q.statements.length;right=q.statements.filter((s,i)=>typeof a?.[i]==='boolean'&&a[i]===s.answer).length;}
      if(q.type==='order'){units=q.correctOrder.length;right=q.correctOrder.filter((id,i)=>Array.isArray(a)&&a[i]===id).length;}
      if(q.type==='match'){units=q.pairs.length;right=q.pairs.filter(p=>a?.[p.id]===p.id).length;}
      return {units,right,credit:right/units,full:right===units&&answerComplete(q,a),complete:Boolean(answerComplete(q,a))};
    }
    function summarize(s){
      const grades=s.ids.map(id=>grade(byId.get(id),s.answers[id]));
      const total=grades.reduce((n,g)=>n+g.credit,0);
      return {score:Math.round(total/s.ids.length*100)/10,full:grades.filter(g=>g.full).length,partial:grades.filter(g=>g.credit>0&&!g.full).length,unanswered:grades.filter(g=>!g.complete).length,total:s.ids.length,grades};
    }
    function stats(){return {attempts:saved.attempts.length,answered:saved.attempts.reduce((n,s)=>n+s.ids.length,0),correct:saved.attempts.reduce((n,s)=>n+summarize(s).full,0),wrong:saved.wrongIds.length};}
    function updatePersonal(){app.onProgress(stats(),storageAvailable);renderDashboard();}
    const saveDraft = () => {if(session&&!session.finishedAt){saved.draft=session;persist();}};
    function rememberGrade(q,a){const ids=new Set(saved.wrongIds);if(grade(q,a).full)ids.delete(q.id);else ids.add(q.id);saved.wrongIds=[...ids];persist();updatePersonal();}
    function stageName(index){return app.stages[index].title;}
    function scopeText(q){return `${stageName(q.stage)} · ${app.stages[q.stage].subperiods[q.subperiod].name}`;}
    function selectedPeriods(){return [...$('review-period-checks').querySelectorAll('input:checked')].map(n=>Number(n.value));}
    function setSelectedPeriods(values){for(const n of $('review-period-checks').querySelectorAll('input'))n.checked=values.includes(Number(n.value));$('review-period').value=values.length===1?String(values[0]):'all';updateAvailability();}
    function activeTrack(){return $('review-stage').value==='3'&&Object.hasOwn(studyTracks,$('review-focus').value)?$('review-focus').value:null;}
    function latestGrades(){const grades=new Map();for(const attempt of [...(saved.draft?[saved.draft]:[]),...saved.attempts])for(const id of attempt.ids)if(!grades.has(id)&&(attempt.finishedAt||attempt.checked[id]))grades.set(id,grade(byId.get(id),attempt.answers[id]).full);return grades;}
    function studyOverview(parent,theme,pool){parent.replaceChildren();const track=Object.hasOwn(studyTracks,theme)?studyTracks[theme]:null;if(!track)return;make(parent,'p',track.goal);const grades=latestGrades(),right=pool.filter(q=>grades.get(q.id)===true).length,answered=pool.filter(q=>grades.has(q.id)).length;make(parent,'p',`Phạm vi đang chọn: ${pool.length} câu · Đã trả lời ${answered} · Lần trả lời gần nhất đúng: ${right}.`,'rv-meta');const list=make(parent,'ol','','rv-study-steps');for(const [step,label] of Object.entries(learningSteps)){const qs=pool.filter(q=>q.learningStep===step);if(qs.length){const item=make(list,'li');make(item,'strong',label);make(item,'span',`${qs.filter(q=>grades.get(q.id)===true).length}/${qs.length} câu trả lời đúng gần nhất`);}}make(parent,'p','Tiến độ dựa trên lượt đang làm đã kiểm tra và tối đa 20 lượt gần nhất còn lưu trên trình duyệt; không phải đánh giá toàn bộ mức độ hiểu bài.','rv-meta');}
    function chooseTrack(theme){$('review-focus').value=Object.hasOwn(studyTracks,theme)?theme:'all';if(Object.hasOwn(studyTracks,theme)){for(const id of ['topic','level'])$('review-'+id).value='all';setSelectedPeriods(studyTracks[theme].periods);}else updateAvailability();}
    function configureStudySession(s){$('review-stage').value='3';updatePeriods();chooseTrack(s.studyTheme);for(const name of ['topic','level','count']){const node=$('review-'+name),value=s.studyConfig?.[name];if([...node.options].some(o=>o.value===value))node.value=value;}$('review-guided').checked=s.guided!==false;selectMode(s.mode==='exam'?'exam':'practice');}
    function matchingPool(){const chosen=selectedPeriods();return bank.filter(q=>q.type==='choice'&&$('review-stage').value!=='all'&&q.stage===Number($('review-stage').value)&&chosen.includes(q.subperiod)&&(!activeTrack()||q.studyTheme===activeTrack())&&($('review-topic').value==='all'||q.topic===$('review-topic').value)&&($('review-level').value==='all'||q.level===$('review-level').value));}
    function chooseQuestions(pool,count){
      const exposure=new Map();for(const attempt of [...saved.attempts,...(saved.draft?[saved.draft]:[])])for(const id of attempt.ids)exposure.set(id,(exposure.get(id)||0)+1);
      if(mode==='practice'&&activeTrack()&&$('review-guided').checked){const grades=latestGrades(),steps=Object.keys(learningSteps),position=new Map(bank.map((q,i)=>[q.id,i]));return [...pool].sort((a,b)=>Number(grades.get(a.id)===true)-Number(grades.get(b.id)===true)||steps.indexOf(a.learningStep)-steps.indexOf(b.learningStep)||(exposure.get(a.id)||0)-(exposure.get(b.id)||0)||position.get(a.id)-position.get(b.id)).slice(0,count);}
      const remaining=shuffle(pool),selected=[],stages=new Map(),formats=new Map(),periodCounts=new Map();
      while(selected.length<count&&remaining.length){
        let best=0,bestScore=Infinity;
        remaining.forEach((q,i)=>{const score=(exposure.get(q.id)||0)*1000+(stages.get(q.stage)||0)*10+(formats.get(q.type)||0)*12+(periodCounts.get(q.subperiod)||0)*10000;if(score<bestScore){best=i;bestScore=score;}});
        const q=remaining.splice(best,1)[0];selected.push(q);periodCounts.set(q.subperiod,(periodCounts.get(q.subperiod)||0)+1);stages.set(q.stage,(stages.get(q.stage)||0)+1);formats.set(q.type,(formats.get(q.type)||0)+1);
      }
      return shuffle(selected);
    }
    function readingScope(){const scope=app.getReadingScope?.();return scope&&app.stages[scope.stage]?.subperiods[scope.period]?scope:{stage:0,period:0};}
    function renderDashboard(){
      const summary=stats();$('review-total-metric').textContent=String(bank.filter(q=>q.type==='choice').length);$('review-attempt-metric').textContent=String(summary.attempts);$('review-weak-metric').textContent=String(summary.wrong);
      for(const b of document.querySelectorAll('[data-review-pack]')){const kind=b.dataset.reviewPack,count=bank.filter(q=>kind==='identity'?q.presentation==='identity':kind==='timeline'?q.type==='order':q.type==='truefalse').length;b.disabled=!count;b.title=`${count} câu trong bộ này`;}const scope=readingScope();$('review-lesson-name').textContent=app.stages[scope.stage].subperiods[scope.period].name;
      $('review-consolidate').disabled=!summary.wrong;$('review-consolidate-note').textContent=summary.wrong?`${summary.wrong} câu đang cần xem lại.`:'Danh sách sẽ xuất hiện khi có câu cần củng cố.';
      $('review-weak-count').textContent=summary.wrong?`(${summary.wrong} câu)`:'';
      const list=$('review-weak-periods');list.replaceChildren();
      const groups=new Map();for(const id of saved.wrongIds){const q=byId.get(id),key=`${q.stage}:${q.subperiod}`;if(!groups.has(key))groups.set(key,{stage:q.stage,period:q.subperiod,ids:[]});groups.get(key).ids.push(id);}
      if(!groups.size)make(list,'p','Chưa có câu cần củng cố. Hãy bắt đầu một lượt học để tự kiểm tra.','rv-empty');
      for(const group of [...groups.values()].sort((a,b)=>b.ids.length-a.ids.length)){
        const row=make(list,'div','','rv-weak-row'),text=make(row,'div');make(text,'strong',app.stages[group.stage].subperiods[group.period].name);make(text,'p',`${group.ids.length} câu cần củng cố · Giai đoạn ${group.stage+1}`,'rv-meta');button(row,'Ôn các câu này',()=>preset('weak',group));
      }
    }
    function preset(kind,scope=null){
      if(kind==='lesson'){const c=readingScope();openLesson(c.stage,c.period);return;}
      app.onNavigation?.('before');$('review-stage').value=scope?String(scope.stage):'all';updatePeriods();if(scope)setSelectedPeriods([scope.period]);
      for(const id of ['topic','type','level','style'])$('review-'+id).value='all';$('review-count').value=kind==='quest'?'7':kind==='quick'||['identity','timeline','detective'].includes(kind)?'5':'10';if(kind==='quest')$('review-style').value='quest';else if(['identity','timeline','detective'].includes(kind))$('review-style').value=kind;selectMode('practice');
      if(saved.draft){renderSetup();const target=kind==='weak'?$('review-wrong-start'):$('review-resume');if(target.tagName!=='BUTTON')target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'smooth'});announce(kind==='weak'?'Đã chọn phạm vi cần củng cố. Bạn có thể tiếp tục lượt đang làm hoặc chọn ôn lại câu cần củng cố để bắt đầu lượt mới.':'Đã chọn lượt học mới. Bạn có thể tiếp tục lượt đang làm hoặc bắt đầu lượt đã chọn.');}
      else start(kind==='weak',kind==='quest'?'quest':null);
    }
    const choiceOrder=q=>session?.choices?.[q.id]||q.options.map((_,i)=>i);
    function updateAvailability(){
      const pool=matchingPool(),count=Math.min(Number($('review-count').value),pool.length),wrong=pool.filter(q=>saved.wrongIds.includes(q.id)).length;
      $('review-bank-count').textContent=`${bank.filter(q=>q.type==='choice').length} câu trắc nghiệm có giải thích`;for(const b of $('review-stage-cards').children)b.setAttribute('aria-pressed',String(b.dataset.stage===$('review-stage').value));$('review-period-hint').textContent=$('review-stage').value==='all'?'Chọn giai đoạn lớn trước để xem các thời kỳ.':`Đã chọn ${selectedPeriods().length} thời kỳ. Có thể kết hợp nhiều thời kỳ để so sánh và hệ thống kiến thức.`;
      $('review-availability').textContent=!pool.length?$('review-stage').value==='all'?'Bắt đầu bằng việc chọn một giai đoạn lớn.':!selectedPeriods().length?'Chọn ít nhất một thời kỳ nhỏ để bắt đầu.':'Chưa có câu hỏi phù hợp; hãy mở rộng chủ đề hoặc mức độ.':`${pool.length} câu phù hợp · Lượt này sẽ có ${count} câu${pool.length<Number($('review-count').value)?' (sử dụng toàn bộ câu hiện có trong phạm vi đã chọn)':''}.`;
      $('review-study-panel').hidden=$('review-stage').value!=='3';$('review-study-details').hidden=!activeTrack();$('review-guided').disabled=!activeTrack()||mode!=='practice';studyOverview($('review-study-overview'),activeTrack(),pool);
      $('review-start').disabled=!pool.length;
      $('review-wrong-start').disabled=!wrong;
      $('review-wrong-start').textContent=`Ôn lại câu cần củng cố${wrong?` (${wrong})`:''}`;
      app.onDiscovery?.($('review-discovery'),{stage:$('review-stage').value==='all'?null:Number($('review-stage').value)});
    }
    function selectMode(value){mode=value;document.querySelectorAll('[data-review-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.reviewMode===mode)));$('review-duration-field').hidden=mode!=='exam';$('review-start').textContent=mode==='practice'?'Bắt đầu ôn tập':'Bắt đầu kiểm tra';updateAvailability();}
    function updatePeriods(){$('review-focus').value='all';const select=$('review-period');select.replaceChildren();make(select,'option','Tất cả thời kỳ').value='all';select.disabled=$('review-stage').value==='all';const list=$('review-period-checks');list.replaceChildren();$('review-period-all').disabled=select.disabled;$('review-period-none').disabled=select.disabled;if(!select.disabled)app.stages[Number($('review-stage').value)].subperiods.forEach((p,i)=>{make(select,'option',p.name).value=String(i);const label=make(list,'label'),check=make(label,'input');check.type='checkbox';check.value=String(i);const text=make(label,'span');make(text,'strong',p.name);const count=bank.filter(q=>q.type==='choice'&&q.stage===Number($('review-stage').value)&&q.subperiod===i).length;make(text,'small',`${count} câu trắc nghiệm`);check.addEventListener('change',()=>{$('review-focus').value='all';const values=selectedPeriods();select.value=values.length===1?String(values[0]):'all';updateAvailability();});});updateAvailability();}
    function showScreen(name){screen=name;for(const item of ['setup','session','results'])$('review-'+item).hidden=item!==name;app.onNavigation?.('after');}
    function focusQuestion(){const heading=$('review-question');heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
    function renderSetup(){
      showScreen('setup');updateAvailability();renderHistory();renderDashboard();const resume=$('review-resume');resume.replaceChildren();resume.hidden=!saved.draft;
      if(saved.draft){const draft=saved.draft;const box=make(resume,'div');make(box,'strong','Bạn có một lượt đang làm');make(box,'p',`${draft.mode==='practice'?'Ôn theo chủ đề':'Tự kiểm tra'} · Đã trả lời ${draft.ids.filter(id=>answerComplete(byId.get(id),draft.answers[id])).length}/${draft.ids.length} câu.`);make(box,'p','Bắt đầu lượt mới sẽ thay thế lượt đang làm này.','rv-meta');button(resume,'Tiếp tục lượt học',()=>{session=saved.draft;if(checkDeadline())return;renderSession();focusQuestion();},'rv-primary');}
    }
    function renderHistory(){
      const list=$('review-history-list');list.replaceChildren();$('review-completed-count').textContent=`${saved.attempts.length} lượt đã hoàn thành`;
      if(!saved.attempts.length){make(list,'p','Chưa có lượt học hoàn thành. Kết quả đầu tiên sẽ xuất hiện ở đây.','rv-empty');return;}
      saved.attempts.slice(0,5).forEach(s=>{const row=make(list,'div','','rv-history-row'),info=make(row,'div');make(info,'h4',s.mode==='practice'?'Ôn tập theo phạm vi đã chọn':'Tự kiểm tra tổng hợp');make(info,'p',`${new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(s.finishedAt)} · ${s.ids.length} câu`,'rv-meta');const tools=make(row,'div','','rv-history-tools');make(tools,'span',`${fmt(summarize(s).score)} / 10`,'rv-history-score');button(tools,'Xem lại',()=>{session=s;renderResults();$('review-results-title').focus();});});
    }
    function start(useWrong=false,variant=null){
      let pool=matchingPool();if(useWrong)pool=pool.filter(q=>saved.wrongIds.includes(q.id));if(!pool.length){announce('Hãy chọn một giai đoạn lớn và ít nhất một thời kỳ nhỏ.');return;}
      const selected=chooseQuestions(pool,Math.min(Number($('review-count').value),pool.length));const actualMode=useWrong?'practice':mode;
      const mins=actualMode==='exam'?Number($('review-duration').value):0,now=Date.now();
      const stage=$('review-stage').value==='all'?'Cả sáu giai đoạn':stageName(Number($('review-stage').value));
      const lesson=selectedPeriods().length!==1?null:app.stages[Number($('review-stage').value)]?.subperiods[Number($('review-period').value)];
      session={id:`r${now}-${Math.random().toString(36).slice(2,8)}`,mode:actualMode,ids:selected.map(q=>q.id),answers:{},checked:{},flagged:[],index:0,startedAt:now,deadline:mins?now+mins*60000:null,orders:{},matches:{},choices:{},variant:actualMode==='practice'?(variant||($('review-style').value==='all'?null:$('review-style').value)):null,checkHistory:[],clueCounts:{},label:useWrong?'Củng cố những câu cần xem lại':lesson?`${stage} · ${lesson.name}`:stage+' · '+selectedPeriods().length+' thời kỳ'};
      for(const q of selected){if(q.type==='choice')session.choices[q.id]=shuffle(q.options.map((_,i)=>i));if(q.type==='order'){let order=shuffle(q.items.map(i=>i.id));if(order.every((id,i)=>id===q.correctOrder[i]))order=[...order.slice(1),order[0]];session.orders[q.id]=order;}if(q.type==='match')session.matches[q.id]=shuffle(q.pairs.map(p=>p.id));}
      session.studyTheme=activeTrack();session.studyConfig=Object.fromEntries(['topic','level','count'].map(name=>[name,$('review-'+name).value]));session.guided=actualMode==='practice'&&Boolean(activeTrack())&&$('review-guided').checked;if(session.studyTheme)session.label=studyTracks[session.studyTheme].title;
      saveDraft();lastTimerMinute=null;renderSession();focusQuestion();announce(`Đã bắt đầu lượt ${actualMode==='practice'?'ôn tập':'kiểm tra'} gồm ${session.ids.length} câu.`);
    }
    function currentQuestion(){return byId.get(session.ids[session.index]);}
    function renderSession(){
      showScreen('session');$('review-session-mode').textContent=session.mode==='practice'?'ÔN TẬP THEO NHỊP CỦA BẠN':'TỰ KIỂM TRA TỔNG HỢP';$('review-session-title').textContent=session.label||'Lượt ôn tập';$('review-submit').textContent=session.mode==='exam'?'Nộp bài':'Kết thúc lượt học';$('review-submit-confirm').hidden=true;renderQuestion();renderTracker();renderTimer();renderGameStrip();
    }
    function journeyStats(){let streak=0,best=0;const ids=[...new Set(session?.checkHistory||session?.ids.filter(id=>session.checked[id])||[])].filter(id=>session.ids.includes(id)&&session.checked[id]);for(const id of ids){if(grade(byId.get(id),session.answers[id]).full){streak++;best=Math.max(best,streak);}else streak=0;}return {streak,best,checked:session?.ids.filter(id=>session.checked[id]).length||0};}
    function renderGameStrip(){const bar=$('review-game-strip');bar.hidden=!session?.variant;if(bar.hidden)return;const {streak,best,checked}=journeyStats();bar.replaceChildren();make(bar,'strong',session.variant==='quest'?`Hành trình ${session.ids.length} câu`:session.variant==='identity'?'Ai là ai?':session.variant==='timeline'?'Xếp dòng thời gian':'Săn lỗi hiểu nhầm');make(bar,'span',`Đã khám phá ${checked}/${session.ids.length} câu`);make(bar,'span',`Chuỗi đúng: ${streak}`,'rv-streak');if(best>=3)make(bar,'span',`Dấu mốc nhỏ: ${best} câu liên tiếp`,'rv-streak-milestone');}
    function renderTracker(){
      const count=session.ids.filter(id=>answerComplete(byId.get(id),session.answers[id])).length;
      $('review-progress-text').textContent=`Đã trả lời ${count} / ${session.ids.length} câu`;$('review-progress').max=session.ids.length;$('review-progress').value=count;
      const grid=$('review-question-grid');grid.replaceChildren();
      session.ids.forEach((id,i)=>{const complete=answerComplete(byId.get(id),session.answers[id]),flagged=session.flagged.includes(id);const b=button(grid,String(i+1),()=>{session.index=i;saveDraft();renderQuestion();renderTracker();focusQuestion();},'');b.classList.toggle('rv-answered',Boolean(complete));b.classList.toggle('rv-checked',Boolean(session.checked[id]));if(session.mode==='practice'&&session.checked[id])b.classList.add(grade(byId.get(id),session.answers[id]).full?'rv-grid-correct':'rv-grid-incorrect');if(session.mode==='practice'&&session.checked[id])make(b,'span',grade(byId.get(id),session.answers[id]).full?'✓':'✕','rv-grid-verdict').setAttribute('aria-hidden','true');b.classList.toggle('rv-flagged',flagged);if(i===session.index)b.setAttribute('aria-current','step');b.setAttribute('aria-label',`Câu ${i+1}: ${complete?'đã trả lời':'chưa trả lời'}${flagged?', đã đánh dấu xem lại':''}${session.checked[id]?grade(byId.get(id),session.answers[id]).full?', trả lời đúng':', cần xem lại':''}`);});
      renderGameStrip();const flagged=session.flagged.includes(currentQuestion().id);$('review-flag').setAttribute('aria-pressed',String(flagged));$('review-flag').textContent=flagged?'Bỏ đánh dấu câu này':'Đánh dấu xem lại';
    }
    function renderQuestion(){
      const q=currentQuestion(),a=session.answers[q.id],locked=session.mode==='practice'&&Boolean(session.checked[q.id]);
      $('review-position').textContent=`Câu ${session.index+1} / ${session.ids.length}`;$('review-question-type').textContent=q.presentation==='identity'?'Giải mã nhân vật':types[q.type];$('review-question-level').textContent=levels[q.level]||levels.understand;$('review-question-scope').textContent=`${q.learningStep?learningSteps[q.learningStep]+' · ':''}${topics[q.topic]} · ${scopeText(q)}`;$('review-question').textContent=q.prompt;
      const body=$('review-answer-body');body.replaceChildren();
      if(Array.isArray(q.clues)&&q.clues.length){const panel=make(body,'aside','','rv-clue-panel'),heading=make(panel,'h4','Hồ sơ nhân vật');heading.id='review-clues-title';heading.tabIndex=-1;const count=session.mode==='practice'&&!locked?Math.min(q.clues.length,Math.max(1,Number(session.clueCounts?.[q.id])||1)):q.clues.length,list=make(panel,'ol');for(const clue of q.clues.slice(0,count))make(list,'li',clue);if(count<q.clues.length)button(panel,'Mở thêm manh mối',()=>{session.clueCounts={...(session.clueCounts||{}),[q.id]:count+1};saveDraft();renderQuestion();$('review-clues-title').focus({preventScroll:true});});else if(session.mode==='practice'&&!locked)make(panel,'p','Đã mở đủ manh mối. Hãy đối chiếu các chi tiết để chọn.','rv-meta');}
      if(q.passage){const passage=make(body,'aside','','rv-passage');make(passage,'h4','Đoạn đọc');make(passage,'p',q.passage);}
      if(session.mode==='practice'&&!locked&&q.hint&&!Array.isArray(q.clues)){const hint=make(body,'details','','rv-hint');make(hint,'summary','Gợi ý cách suy luận');make(hint,'p',q.hint);hint.open=Array.isArray(session.hints)&&session.hints.includes(q.id);hint.addEventListener('toggle',()=>{const ids=new Set(Array.isArray(session.hints)?session.hints:[]);if(hint.open)ids.add(q.id);else ids.delete(q.id);session.hints=[...ids];saveDraft();});}
      if(q.type==='choice'){if(q.stimulus){const claims=make(body,'ol','','rv-stimulus');for(const text of q.stimulus)make(claims,'li',text);}
        const fs=make(body,'fieldset','','rv-answer-fieldset');make(fs,'legend','Chọn một đáp án','rv-sr');const options=make(fs,'div','','rv-options');
        choiceOrder(q).forEach((i,position)=>{const text=q.options[i],label=make(options,'label','','rv-option'),input=make(label,'input');input.type='radio';input.name='review-choice';input.value=String(i);input.checked=a===i;input.disabled=locked;input.dataset.answer='choice';make(label,'span',String.fromCharCode(65+position),'rv-option-letter');const content=make(label,'span',text);if(locked&&(i===q.answer||i===a)){label.classList.add(i===q.answer?'rv-state-correct':'rv-state-incorrect');make(content,'span',i===q.answer?'✓ Đáp án đúng':'✕ Bạn chọn sai','rv-verdict');}});
      }
      if(q.type==='truefalse')q.statements.forEach((statement,i)=>{
        const fs=make(body,'fieldset','','rv-tf-row');make(fs,'legend',`${String.fromCharCode(97+i)}. ${statement.text}`);const choices=make(fs,'div','','rv-tf-options');
        for(const value of [true,false]){const label=make(choices,'label');const input=make(label,'input');input.type='radio';input.name=`review-tf-${i}`;input.value=String(value);input.dataset.answer='truefalse';input.dataset.index=String(i);input.checked=a?.[i]===value;input.disabled=locked;make(label,'span',value?'Đúng':'Sai');}
        if(locked){const correct=a?.[i]===statement.answer;fs.classList.add(correct?'rv-state-correct':'rv-state-incorrect');make(fs,'p',`${correct?'✓ Bạn chọn đúng':'✕ Bạn chọn sai'} · Đáp án: ${statement.answer?'Đúng':'Sai'}`,'rv-verdict');}
      });
      if(q.type==='order'){
        make(body,'p','Sắp xếp từ sự kiện sớm nhất đến muộn nhất bằng các nút Lên / Xuống.','rv-meta');const list=make(body,'ol','','rv-order-list'),order=Array.isArray(a)?a:session.orders[q.id];
        order.forEach((id,i)=>{const item=q.items.find(x=>x.id===id),row=make(list,'li','','rv-order-row');make(row,'span',String(i+1));make(row,'span',item.text,'rv-order-text');const tools=make(row,'div','','rv-order-tools');for(const [direction,label] of [[-1,'Lên'],[1,'Xuống']]){const b=button(tools,label,()=>{const next=[...order];[next[i],next[i+direction]]=[next[i+direction],next[i]];session.answers[q.id]=next;saveDraft();renderQuestion();renderTracker();const target=[...$('review-answer-body').querySelectorAll('[data-move-id]')].find(e=>e.dataset.moveId===id&&!e.disabled);target?.focus();});b.disabled=locked||(direction===-1&&i===0)||(direction===1&&i===order.length-1);b.dataset.moveId=id;b.setAttribute('aria-label',`${label==='Lên'?'Đưa lên':'Đưa xuống'}: ${item.text}`);}});
        if(session.mode==='exam'&&!a)button(body,'Dùng thứ tự đang hiển thị',()=>{session.answers[q.id]=[...order];saveDraft();renderTracker();updateAnswerStatus();});
      }
      if(q.type==='match'){
        make(body,'p','Chọn nội dung tương ứng cho từng mục. Mỗi đáp án phù hợp với một mục.','rv-meta');const list=make(body,'div','','rv-match-list');
        q.pairs.forEach(pair=>{const row=make(list,'div','','rv-match-row'),label=make(row,'label');make(label,'span',pair.left);const select=make(label,'select');select.dataset.answer='match';select.dataset.pair=pair.id;make(select,'option','Chọn nội dung phù hợp').value='';for(const id of session.matches[q.id]){const p=q.pairs.find(item=>item.id===id);make(select,'option',p.right).value=id;}select.value=a?.[pair.id]||'';select.disabled=locked;const picked=q.pairs.find(p=>p.id===a?.[pair.id]),description=make(row,'p',picked?`Đã chọn: ${picked.right}`:'','rv-match-selection');description.id=`rv-match-desc-${q.id}-${pair.id}`;description.hidden=!picked;select.setAttribute('aria-describedby',description.id);});
      }
      $('review-prev').disabled=session.index===0;$('review-next').disabled=session.index===session.ids.length-1;$('review-check').hidden=session.mode!=='practice';$('review-check').disabled=locked||(!answerComplete(q,a)&&q.type!=='order');
      const feedback=$('review-feedback');feedback.replaceChildren();feedback.hidden=!locked;if(locked){renderAnswerReview(feedback,q,a,true);const actions=make(feedback,'div','','rv-actions');if(session.index<session.ids.length-1)button(actions,'Tiếp tục sang câu sau',()=>navigate(1),'rv-primary');else button(actions,'Xem kết quả lượt học',askSubmit,'rv-primary');}
      updateAnswerStatus();
    }
    function updateAnswerStatus(){const q=currentQuestion(),complete=answerComplete(q,session.answers[q.id]),checked=Boolean(session.checked[q.id]);$('review-answer-status').textContent=session.mode==='practice'?(checked?'Câu này đã được chữa. Bạn có thể đọc giải thích và chuyển sang câu khác.':complete||q.type==='order'?'Chọn “Kiểm tra đáp án” khi bạn đã sẵn sàng.':'Trả lời đủ các phần để kiểm tra đáp án.'):(complete?'Đã lưu câu trả lời. Bạn có thể thay đổi trước khi nộp bài.':'Câu này chưa có câu trả lời đầy đủ. Bạn có thể quay lại sau.');if(session.mode==='practice')$('review-check').disabled=checked||(!complete&&q.type!=='order');}
    function sourceDetails(parent,ids){const details=make(parent,'details','','rv-source');make(details,'summary','Nguồn đối chiếu');const list=make(details,'ul');for(const id of [...new Set(ids)]){const source=app.sources[id];if(!source)continue;const li=make(list,'li'),a=make(li,'a',source.title);a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';make(li,'span',source.publisher);}}
    function renderAnswerReview(parent,q,a,withHeading){
      const g=grade(q,a);parent.classList.toggle('rv-correct',g.full);if(withHeading)make(parent,'h4',g.full?'Bạn đã hiểu đúng':'Cùng xem lại câu này');make(parent,'p',`${g.full?'Hoàn toàn đúng':g.credit?'Đúng một phần':'Chưa chính xác'} · ${g.right}/${g.units} ${q.type==='order'?'vị trí':q.type==='match'?'cặp':q.type==='truefalse'?'ý':'đáp án'} đúng.`,'rv-feedback-summary');make(parent,'p',q.explanation);
      if(q.type==='choice'){
        make(parent,'p',`Đáp án đúng: ${q.options[q.answer]}`,'rv-answer-key');
        const detail=make(parent,'details','','rv-option-explanations');make(detail,'summary','Vì sao từng phương án đúng hoặc sai?');
        choiceOrder(q).forEach((i,position)=>{const row=make(detail,'div','',`rv-answer-detail${i===q.answer?' rv-is-correct':a===i?' rv-is-wrong':''}`);make(row,'h5',`${String.fromCharCode(65+position)}. ${q.options[i]}${i===q.answer?' · Đáp án đúng':''}${a===i?' · Bạn đã chọn':''}`);make(row,'p',q.optionExplanations[i]);});
      }
      if(q.type==='truefalse')q.statements.forEach((s,i)=>{const answered=typeof a?.[i]==='boolean',correct=answered&&a[i]===s.answer,row=make(parent,'div','',`rv-answer-detail ${correct?'rv-is-correct':answered?'rv-is-wrong':'rv-is-unanswered'}`);make(row,'p',correct?'✓ Bạn chọn đúng':answered?'✕ Bạn chọn sai':'Chưa trả lời','rv-verdict');make(row,'h5',`${String.fromCharCode(97+i)}. ${s.text}`);make(row,'p',`Bạn chọn: ${answered?(a[i]?'Đúng':'Sai'):'Chưa trả lời'} · Đáp án: ${s.answer?'Đúng':'Sai'}.`);make(row,'p',s.explanation);});
      if(q.type==='order'){
        const columns=make(parent,'div','','rv-sequences');for(const [title,ids] of [['Thứ tự bạn chọn',Array.isArray(a)?a:[]],['Thứ tự đúng',q.correctOrder]]){const col=make(columns,'div');make(col,'h5',title);if(!ids.length){make(col,'p','Chưa sắp xếp.');continue;}const ol=make(col,'ol');for(const id of ids)make(ol,'li',q.items.find(item=>item.id===id)?.text||'');}
      }
      if(q.type==='match')q.pairs.forEach(pair=>{const picked=q.pairs.find(p=>p.id===a?.[pair.id]),row=make(parent,'div','',`rv-answer-detail ${a?.[pair.id]===pair.id?'rv-is-correct':'rv-is-wrong'}`);make(row,'h5',pair.left);make(row,'p',`Bạn chọn: ${picked?.right||'Chưa trả lời'}`);make(row,'p',`Đáp án đúng: ${pair.right}`);});
      const pitfall=make(parent,'aside','','rv-pitfall');make(pitfall,'h5','Điểm cần phân biệt');make(pitfall,'p',q.pitfall);sourceDetails(parent,q.sourceIds);button(parent,'Đọc lại thời kỳ liên quan',()=>{saveDraft();app.onRead(q);});
    }
    function navigate(step){if(checkDeadline())return;session.index=Math.max(0,Math.min(session.ids.length-1,session.index+step));saveDraft();renderQuestion();renderTracker();focusQuestion();}
    function askSubmit(){if(checkDeadline())return;const unanswered=session.ids.filter(id=>!answerComplete(byId.get(id),session.answers[id])).length,unchecked=session.mode==='practice'?session.ids.filter(id=>!session.checked[id]).length:0;$('review-submit-message').textContent=`${unanswered?`Còn ${unanswered} câu chưa trả lời đầy đủ. `:''}${unchecked?`Có ${unchecked} câu chưa kiểm tra đáp án. `:''}Kết thúc để xem kết quả và giải thích toàn bộ bài.`;$('review-confirm-submit').textContent=session.mode==='exam'?'Xác nhận nộp bài':'Xem kết quả';$('review-submit-confirm').hidden=false;$('review-confirm-submit').focus();}
    function finish(reason='submitted'){
      if(!session||session.finishedAt)return;app.onNavigation?.('before');session.finishedAt=reason==='time'&&session.deadline?Math.min(Date.now(),session.deadline):Date.now();session.finishReason=reason;
      const wrong=new Set(saved.wrongIds);for(const id of session.ids){if(grade(byId.get(id),session.answers[id]).full)wrong.delete(id);else wrong.add(id);}saved.wrongIds=[...wrong];saved.attempts=[session,...saved.attempts.filter(s=>s.id!==session.id)].slice(0,20);saved.draft=null;persist();document.dispatchEvent(new CustomEvent('vntt:attempt-finished',{detail:JSON.parse(JSON.stringify(session))}));updatePersonal();renderResults();$('review-results-title').focus();$('review-results-title').scrollIntoView({block:'start',behavior:'smooth'});announce(reason==='time'?'Đã hết thời gian. Bài được nộp và chấm theo câu trả lời đã lưu.':'Đã hoàn thành lượt học. Bạn có thể xem kết quả và chữa bài.');
    }
    function renderResults(){
      showScreen('results');const parent=$('review-results');parent.replaceChildren();const summary=summarize(session),wrong=session.ids.filter(id=>!grade(byId.get(id),session.answers[id]).full);
      const overview=make(parent,'div','','rv-panel'),head=make(overview,'div','','rv-result-heading');make(head,'p',session.mode==='exam'?'KẾT QUẢ TỰ KIỂM TRA':'KẾT QUẢ LƯỢT ÔN TẬP','rv-eyebrow');const title=make(head,'h3',summary.score===10?'Bạn đã hoàn thành rất tốt':'Nhìn lại điều đã hiểu');title.id='review-results-title';title.tabIndex=-1;make(head,'p',session.finishReason==='time'?'Đã hết thời gian. Bài được chấm theo các câu trả lời đã lưu.':'Đọc lại lời giải và dành lượt tiếp theo cho những phần còn cần củng cố.');
      const grid=make(overview,'div','','rv-result-overview'),score=make(grid,'div','','rv-score');make(score,'p','Điểm quy đổi');make(score,'p',`${fmt(summary.score)} / 10`,'rv-score-value');make(score,'p','Tối đa 1 điểm cho mỗi câu');const facts=make(grid,'div','','rv-result-facts');make(facts,'p',`Hoàn toàn đúng: ${summary.full}/${summary.total} câu`);make(facts,'p',`Đúng một phần: ${summary.partial} câu`);make(facts,'p',`Chưa trả lời đủ: ${summary.unanswered} câu`);const seconds=Math.max(0,Math.floor((session.finishedAt-session.startedAt)/1000));make(facts,'p',`Thời gian: ${Math.floor(seconds/60)} phút ${seconds%60} giây`);
      const groups=make(overview,'div','','rv-topic-results');make(groups,'h4','Kết quả theo chủ đề trong lượt này');for(const [key,label] of Object.entries(topics)){const ids=session.ids.filter(id=>byId.get(id).topic===key);if(!ids.length)continue;const points=ids.reduce((n,id)=>n+grade(byId.get(id),session.answers[id]).credit,0),row=make(groups,'div','','rv-topic-row'),p=make(row,'p');make(p,'span',label);make(p,'span',`${Math.round(points/ids.length*100)}% · ${ids.length} câu`);const progress=make(row,'progress');progress.max=ids.length;progress.value=points;progress.setAttribute('aria-label',`${label}: ${Math.round(points/ids.length*100)} phần trăm trong lượt này`);}
      make(groups,'p','Các tỉ lệ chỉ phản ánh câu hỏi trong lượt này; nên đối chiếu qua nhiều lượt học.','rv-meta');const actions=make(overview,'div','','rv-actions');const retry=button(actions,`Ôn lại ${wrong.length} câu cần củng cố`,()=>startFromIds(wrong),'rv-primary');retry.disabled=!wrong.length;button(actions,'Chọn lượt học mới',renderSetup);
      if(Object.hasOwn(studyTracks,session.studyTheme)){const track=studyTracks[session.studyTheme],reflection=make(overview,'section','','rv-study-reflection');make(reflection,'h4','Kết nối kiến thức sau lượt học');make(reflection,'p',track.transfer);make(reflection,'p','Thử tự giải thích bằng lời của bạn trước khi xem lại lời giải. Đúng đáp án là một bước; lập luận được mới giúp ghi nhớ lâu.','rv-meta');button(reflection,'Tiếp tục mạch học này',()=>{configureStudySession(session);selectMode('practice');if(saved.draft)renderSetup();else start();},'rv-primary');}
      if(wrong.length){
        const next=make(overview,'div','','rv-next-reading');make(next,'h4','Nên đọc lại phần nào?');const groups=new Map();for(const id of wrong){const q=byId.get(id),key=`${q.stage}:${q.subperiod}`;if(!groups.has(key))groups.set(key,{q,count:0});groups.get(key).count++;}
        for(const {q,count} of [...groups.values()].sort((a,b)=>b.count-a.count).slice(0,3)){const row=make(next,'div','','rv-weak-row'),text=make(row,'div');make(text,'strong',app.stages[q.stage].subperiods[q.subperiod].name);make(text,'p',`${count} câu trong lượt này chưa đúng hoàn toàn`,'rv-meta');button(row,'Đọc lại bài',()=>app.onRead(q));}
      }
      if(session.variant){const journey=journeyStats(),stamp=make(overview,'p',`Đã khám phá ${journey.checked}/${session.ids.length} câu · Chuỗi đúng tốt nhất: ${journey.best} câu.`,'rv-journey-result');}
      const solutions=make(parent,'div','','rv-panel');make(solutions,'h3','Chữa bài và đọc lại');const filter=make(solutions,'label','','rv-results-filter'),checkbox=make(filter,'input');checkbox.type='checkbox';checkbox.checked=wrong.length>0;make(filter,'span','Chỉ hiện câu cần củng cố');const list=make(solutions,'div');
      const fill=()=>{list.replaceChildren();const ids=checkbox.checked?wrong:session.ids;if(!ids.length){make(list,'p','Không có câu cần củng cố trong lượt này. Bỏ chọn bộ lọc để xem toàn bộ lời giải.','rv-empty');return;}for(const id of ids){const q=byId.get(id),g=grade(q,session.answers[id]),details=make(list,'details','',`rv-result-question ${g.full?'rv-state-correct':g.complete||g.credit?'rv-state-incorrect':'rv-state-unanswered'}`),s=make(details,'summary',`Câu ${session.ids.indexOf(id)+1}. ${q.prompt}`);make(s,'span',`${g.full?'✓ Hoàn toàn đúng':g.credit?'✕ Đúng một phần':g.complete?'✕ Cần xem lại':'Chưa trả lời đầy đủ'} · ${types[q.type]}`);const body=make(details,'div','','rv-answer-review');renderAnswerReview(body,q,session.answers[id],false);}};
      checkbox.addEventListener('change',fill);fill();
      const discoveries=make(parent,'section');discoveries.id='review-results-discovery';discoveries.setAttribute('aria-label','Khám phá thêm sau lượt ôn tập');const stages=[...new Set(session.ids.map(id=>byId.get(id).stage))];app.onDiscovery?.(discoveries,{stage:stages.length===1?stages[0]:null});
    }
    function startFromIds(ids,replace=false){if(!ids.length)return;if(saved.draft&&!replace){renderSetup();const resume=$('review-resume');make(resume,'p',`Bạn đang chọn ôn lại ${ids.length} câu. Lượt này sẽ thay thế lượt đang làm.`,'rv-meta');button(resume,'Bắt đầu lượt củng cố này',()=>startFromIds(ids,true),'rv-primary');resume.tabIndex=-1;resume.focus({preventScroll:true});return;}const first=byId.get(ids[0]);$('review-stage').value='all';updatePeriods();$('review-topic').value='all';$('review-type').value='all';const now=Date.now();session={id:`r${now}-${Math.random().toString(36).slice(2,8)}`,mode:'practice',ids:[...ids],answers:{},checked:{},flagged:[],index:0,startedAt:now,deadline:null,orders:{},matches:{},choices:{},label:'Củng cố những câu cần xem lại'};for(const id of ids){const q=byId.get(id);if(q.type==='choice')session.choices[id]=shuffle(q.options.map((_,i)=>i));if(q.type==='order'){let order=shuffle(q.items.map(i=>i.id));if(order.every((v,i)=>v===q.correctOrder[i]))order=[...order.slice(1),order[0]];session.orders[id]=order;}if(q.type==='match')session.matches[id]=shuffle(q.pairs.map(p=>p.id));}saveDraft();renderSession();focusQuestion();}
    function renderTimer(){const timer=$('review-timer');timer.hidden=!session?.deadline||Boolean(session.finishedAt);if(timer.hidden)return;const seconds=Math.max(0,Math.ceil((session.deadline-Date.now())/1000));timer.textContent=`Còn ${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;timer.classList.toggle('rv-time-low',seconds<=60);if(seconds<=60&&lastTimerMinute!==0){lastTimerMinute=0;announce('Bài kiểm tra còn không quá một phút.');}}
    function checkDeadline(){if(session&&!session.finishedAt&&session.deadline&&Date.now()>=session.deadline){finish('time');return true;}return false;}
    app.stages.forEach((stage,i)=>{make($('review-stage'),'option',stage.title).value=String(i);const b=button($('review-stage-cards'),stage.title,()=>{$('review-stage').value=String(i);updatePeriods();},'rv-stage-card');b.dataset.stage=String(i);});$('review-period-all').addEventListener('click',()=>{$('review-focus').value='all';setSelectedPeriods([...$('review-period-checks').querySelectorAll('input')].map(n=>Number(n.value)));});$('review-period-none').addEventListener('click',()=>{$('review-focus').value='all';setSelectedPeriods([]);});for(const [value,label] of Object.entries(topics))make($('review-topic'),'option',label).value=value;
    document.querySelectorAll('[data-review-mode]').forEach(b=>b.addEventListener('click',()=>selectMode(b.dataset.reviewMode)));
    $('review-focus').addEventListener('change',()=>chooseTrack($('review-focus').value));$('review-guided').addEventListener('change',updateAvailability);
    $('review-stage').addEventListener('change',updatePeriods);for(const id of ['review-period','review-topic','review-type','review-level','review-style','review-count'])$(id).addEventListener('change',updateAvailability);
    $('review-challenge').addEventListener('click',()=>preset('quest'));for(const b of document.querySelectorAll('[data-review-pack]'))b.addEventListener('click',()=>preset(b.dataset.reviewPack));
    $('review-quick').addEventListener('click',()=>preset('quick'));$('review-lesson').addEventListener('click',()=>preset('lesson'));$('review-consolidate').addEventListener('click',()=>preset('weak'));
    $('review-config-form').addEventListener('submit',event=>{event.preventDefault();start();});$('review-wrong-start').addEventListener('click',()=>start(true));$('review-return').addEventListener('click',()=>{saveDraft();renderSetup();$('review-title').scrollIntoView({block:'start',behavior:'smooth'});});
    $('review-answer-form').addEventListener('submit',event=>event.preventDefault());
    $('review-answer-form').addEventListener('change',event=>{if(checkDeadline())return;const q=currentQuestion(),target=event.target;if(session.mode==='practice'&&session.checked[q.id])return;if(!target.dataset.answer)return;if(q.type==='choice')session.answers[q.id]=Number(target.value);if(q.type==='truefalse'){const a={...(session.answers[q.id]||{})};a[target.dataset.index]=target.value==='true';session.answers[q.id]=a;}if(q.type==='match'){const a={...(session.answers[q.id]||{})};a[target.dataset.pair]=target.value;session.answers[q.id]=a;const description=document.getElementById(target.getAttribute('aria-describedby')),picked=q.pairs.find(pair=>pair.id===target.value);description.hidden=!picked;description.textContent=picked?`Đã chọn: ${picked.right}`:'';}saveDraft();renderTracker();updateAnswerStatus();});
    $('review-prev').addEventListener('click',()=>navigate(-1));$('review-next').addEventListener('click',()=>navigate(1));$('review-check').addEventListener('click',()=>{if(checkDeadline())return;const q=currentQuestion();if(session.checked[q.id])return;if(q.type==='order'&&!session.answers[q.id])session.answers[q.id]=[...session.orders[q.id]];if(!answerComplete(q,session.answers[q.id]))return;session.checked[q.id]=true;session.checkHistory=[...(session.checkHistory||[]),q.id];rememberGrade(q,session.answers[q.id]);saveDraft();renderQuestion();renderTracker();$('review-feedback').setAttribute('tabindex','-1');$('review-feedback').focus({preventScroll:true});$('review-feedback').scrollIntoView({block:'start',behavior:'smooth'});announce(grade(q,session.answers[q.id]).full?'Bạn đã trả lời đúng. Lời giải đã được mở.':'Lời giải đã được mở. Hãy xem lại những phần chưa chính xác.');});
    $('review-flag').addEventListener('click',()=>{if(checkDeadline())return;const id=currentQuestion().id;session.flagged=session.flagged.includes(id)?session.flagged.filter(x=>x!==id):[...session.flagged,id];saveDraft();renderTracker();});$('review-submit').addEventListener('click',askSubmit);$('review-confirm-submit').addEventListener('click',()=>finish());$('review-cancel-submit').addEventListener('click',()=>{$('review-submit-confirm').hidden=true;$('review-submit').focus();});
    const interval=setInterval(()=>{const draft=saved.draft;if(!draft?.deadline)return;if(Date.now()>=draft.deadline){session=draft;finish('time');}else if(session?.id===draft.id)renderTimer();},1000);
    window.addEventListener('pagehide',()=>{saveDraft();});
    const visibilityObserver=new MutationObserver(()=>{if(!$('view-review').hidden&&screen==='setup')renderDashboard();});visibilityObserver.observe($('view-review'),{attributes:true,attributeFilter:['hidden']});
    persist();renderSetup();updatePersonal();
    if(saved.draft?.deadline&&Date.now()>=saved.draft.deadline){session=saved.draft;finish('time');}
    function getNavigationState(){const filters={};for(const name of ['stage','period','topic','type','level','style','count','duration'])filters[name]=$('review-'+name).value;filters.periods=selectedPeriods().join(',');filters.focus=$('review-focus').value;filters.guided=$('review-guided').checked?'1':'0';return {screen,mode:screen==='setup'?mode:session?.mode||mode,filters,attempt:screen==='setup'?null:session?.id,question:session?.index||0,wrongOnly:$('review-results').querySelector('input[type="checkbox"]')?.checked??true};}
    function restoreNavigationState(value={}){
      const select=(name,v)=>{const node=$('review-'+name);if([...node.options].some(o=>o.value===String(v)))node.value=String(v);};
      const filters=value.filters||{};select('level',filters.level??'all');select('style',filters.style??'all');select('stage',filters.stage??'all');updatePeriods();for(const name of ['period','topic','type','level','style','count','duration'])select(name,filters[name]);setSelectedPeriods(typeof filters.periods==='string'?filters.periods.split(',').filter(v=>/^\d+$/.test(v)).map(Number):filters.period&&filters.period!=='all'?[Number(filters.period)]:[]);if($('review-stage').value==='3'&&Object.hasOwn(studyTracks,filters.focus)&&selectedPeriods().length&&selectedPeriods().every(p=>studyTracks[filters.focus].periods.includes(p)))$('review-focus').value=filters.focus;$('review-guided').checked=filters.guided!=='0';selectMode(value.mode==='exam'?'exam':'practice');
      const candidate=value.attempt?(saved.draft?.id===value.attempt?saved.draft:saved.attempts.find(s=>s.id===value.attempt)):null;
      if(value.screen!=='setup'&&candidate){if(Object.hasOwn(studyTracks,candidate.studyTheme)&&$('review-stage').value==='all'){configureStudySession(candidate);}session=candidate;session.index=Math.max(0,Math.min(session.ids.length-1,Number.isInteger(value.question)?value.question:0));if(!session.finishedAt){if(checkDeadline())return;saveDraft();renderSession();}else{renderResults();const filter=$('review-results').querySelector('input[type="checkbox"]');if(typeof value.wrongOnly==='boolean'&&filter.checked!==value.wrongOnly){filter.checked=value.wrongOnly;filter.dispatchEvent(new Event('change',{bubbles:true}));}}}
      else{renderSetup();if(value.attempt&&!candidate)announce('Lượt học này không còn được lưu trên trình duyệt. Bạn có thể bắt đầu một lượt mới.');}
    }
    const countForLesson=(stage,period)=>bank.filter(q=>q.type==='choice'&&q.stage===stage&&q.subperiod===period).length;
    function openLesson(stage,period){
      if(!app.stages[stage]?.subperiods[period]||!countForLesson(stage,period))return;
      app.onNavigation?.('before');
      $('review-stage').value=String(stage);updatePeriods();setSelectedPeriods([period]);$('review-period').value=String(period);
      $('review-topic').value='all';$('review-type').value='choice';$('review-level').value='all';$('review-style').value='all';$('review-count').value='5';selectMode('practice');
      const draft=saved.draft;
      if(draft&&draft.mode==='practice'&&draft.ids.every(id=>{const q=byId.get(id);return q.stage===stage&&q.subperiod===period;})){
        session=draft;renderSession();focusQuestion();announce('Đã tiếp tục lượt ôn của bài này.');
      }else if(draft){
        renderSetup();$('review-resume').setAttribute('tabindex','-1');$('review-resume').focus({preventScroll:true});$('review-resume').scrollIntoView({block:'start',behavior:'smooth'});
        announce('Đã chọn phạm vi bài vừa đọc. Bạn có thể tiếp tục lượt đang làm hoặc bắt đầu lượt ôn bài này.');
      }else start();
    }
    return {stats,storageAvailable:()=>storageAvailable,getNavigationState,restoreNavigationState,countForLesson,openLesson};
  }
