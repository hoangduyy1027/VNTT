  function initializeTeacherGuidance(){
    const data=JSON.parse(document.getElementById('teacher-guidance-data').textContent),notes=new Map(data.lessons.map(l=>[l.stage+':'+l.subperiod,l])),KEY='vntt.reflections.v1';
    Object.assign(historicalReview.sources,data.sources||{});
    const make=(p,t,text='',cls='')=>{const n=document.createElement(t);if(text)n.textContent=text;if(cls)n.className=cls;p.append(n);return n;};
    let responses={},canSave=true,activeKey=null;
    try{const old=JSON.parse(localStorage.getItem(KEY)||'null');if(old?.version===1&&old.responses&&typeof old.responses==='object')for(const [k,v]of Object.entries(old.responses))if(notes.has(k)&&typeof v==='string')responses[k]=v.slice(0,3000);}catch{canSave=false;}
    const host=document.createElement('details');host.id='teacher-reflection';host.className='teacher-reflection';
    const summary=make(host,'summary','Xâu chuỗi và tự giải thích');summary.id='teacher-reflection-summary';
    const body=make(host,'div','','teacher-reflection-body'),intro=make(body,'p','Thử nói hoặc viết bằng lời của bạn, rồi mở gợi ý để đối chiếu.','reading-meta');
    make(body,'h5','Mạch chính của thời kỳ');const connections=make(body,'ol','','teacher-connections');
    const distinction=make(body,'aside','','teacher-distinction'),distinctionTitle=make(distinction,'h5'),distinctionText=make(distinction,'p');
    const label=make(body,'label');label.htmlFor='teacher-response';label.className='teacher-response-label';
    const response=make(body,'textarea');response.id='teacher-response';response.rows=4;response.maxLength=3000;response.placeholder='Nêu ý chính, giải thích mối liên hệ và dùng một chi tiết trong bài làm căn cứ…';response.setAttribute('aria-describedby','teacher-save-note');
    const status=make(body,'p','','reading-meta');status.id='teacher-save-note';status.setAttribute('role','status');
    const guide=make(body,'details','','teacher-answer-guide');make(guide,'summary','Gợi ý đối chiếu lập luận');const expected=make(guide,'ul');make(guide,'p','Có thể diễn đạt khác. Đối chiếu các ý và căn cứ trong bài; phần này không tự chấm điểm.','reading-meta');
    const refs=make(body,'details','','teacher-sources');make(refs,'summary','Nguồn cho mạch kiến thức');const sourceList=make(refs,'ul');
    document.querySelector('.learning-lesson-actions').before(host);
    function storageNote(){status.textContent=canSave?'Ghi chú tự giải thích được lưu trên trình duyệt này.':'Trình duyệt hiện không lưu được ghi chú. Bạn có thể tự giải thích trong lần mở này.';}
    response.addEventListener('input',()=>{if(!activeKey)return;responses[activeKey]=response.value.slice(0,3000);try{localStorage.setItem(KEY,JSON.stringify({version:1,responses}));canSave=true;}catch{canSave=false;}storageNote();});
    function render(stage,period){const key=stage+':'+period,note=notes.get(key);if(!note)return;
      const goal=timelineStates[stage].root.querySelector('.learning-lesson-goal');goal.querySelector('.teacher-lead')?.remove();const lead=make(goal,'div','','teacher-lead');make(lead,'span','Câu hỏi dẫn đường');make(lead,'p',note.leadQuestion);
      if(stage!==currentPage||activeKey===key)return;activeKey=key;host.open=false;guide.open=false;refs.open=false;
      summary.textContent='Xâu chuỗi và tự giải thích · '+periods[stage].subperiods[period].name;
      connections.replaceChildren();for(const line of note.connections)make(connections,'li',line);
      distinctionTitle.textContent=note.distinction.title;distinctionText.textContent=note.distinction.text;
      label.textContent=note.selfExplain.prompt;response.value=responses[key]||'';expected.replaceChildren();for(const line of note.selfExplain.expectedPoints)make(expected,'li',line);
      sourceList.replaceChildren();for(const id of note.sourceIds){const s=historicalReview.sources[id];if(!s)continue;const li=make(sourceList,'li'),a=make(li,'a',s.title);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';if(s.publisher)make(li,'span',' · '+s.publisher);}storageNote();
    }
    return {render};
  }
