  function initializeExperiencePreferences(){
    const KEY='vntt.preferences.v1',$=id=>document.getElementById(id);
    let value={version:1,theme:'light',language:'vi',textSize:'100',facts:true},canSave=true;
    try{const stored=JSON.parse(localStorage.getItem(KEY)||'null');if(stored?.version===1){if(['light','dark'].includes(stored.theme))value.theme=stored.theme;if(['vi','en'].includes(stored.language))value.language=stored.language;if(['100','112.5','125'].includes(stored.textSize))value.textSize=stored.textSize;if(typeof stored.facts==='boolean')value.facts=stored.facts;}}catch{canSave=false;}
    function storageNote(){$('preferences-storage-note').textContent=canSave?'Các lựa chọn được lưu trên trình duyệt này. Ngôn ngữ menu chỉ đổi các mục điều hướng; bài học vẫn bằng tiếng Việt.':'Trình duyệt hiện không lưu được cài đặt. Các lựa chọn vẫn có hiệu lực trong lần mở này.';}
    function apply(){
      document.body.classList.toggle('dark-mode',value.theme==='dark');document.documentElement.style.fontSize=value.textSize+'%';document.documentElement.style.colorScheme=value.theme==='dark'?'dark':'light';
      $('theme-select').value=value.theme;$('language-select').value=value.language;$('text-size-select').value=value.textSize;$('fact-cards-toggle').checked=value.facts;
      const labels=navTranslations[value.language];vnttToggle.textContent=labels.vntt;otherButtons.forEach(b=>b.textContent=labels[b.dataset.view]);updateProgress();
      document.dispatchEvent(new CustomEvent('vntt:preferences',{detail:{...value}}));storageNote();
    }
    function change(key,next,message){value[key]=next;try{localStorage.setItem(KEY,JSON.stringify(value));canSave=true;}catch{canSave=false;}apply();$('settings-status').textContent=message;}
    $('theme-select').addEventListener('change',e=>change('theme',e.target.value,e.target.value==='dark'?'Đã chuyển sang giao diện tối.':'Đã chuyển sang giao diện sáng.'));
    $('language-select').addEventListener('change',e=>change('language',e.target.value,e.target.value==='en'?'Các mục chính trong menu đã chuyển sang tiếng Anh.':'Các mục chính trong menu đã chuyển sang tiếng Việt.'));
    $('text-size-select').addEventListener('change',e=>change('textSize',e.target.value,'Đã điều chỉnh cỡ chữ.'));
    $('fact-cards-toggle').addEventListener('change',e=>change('facts',e.target.checked,e.target.checked?'Đã bật thẻ Bạn có biết?':'Đã ẩn thẻ Bạn có biết? Bạn vẫn có thể đọc các câu chuyện ở cuối bài.'));
    const main=$('main-content');main.tabIndex=-1;
    if(!$('skip-content')){const a=document.createElement('a');a.id='skip-content';a.href='#main-content';a.className='skip-content';a.textContent='Đến nội dung chính';document.body.prepend(a);}
    const names={home:'Tổng quan',vntt:'Lịch sử Việt Nam',review:'Ôn tập',profile:'Cá nhân',settings:'Cài đặt'};
    function title(){const view=views.find(v=>!v.hidden)?.id.replace('view-','')||'home';document.title=(names[view]||'Lịch sử Việt Nam')+' · VNTT';}
    const observer=new MutationObserver(title);for(const view of views)observer.observe(view,{attributes:true,attributeFilter:['hidden']});title();apply();
    return {factCards:()=>value.facts};
  }
