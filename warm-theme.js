  // Keep the single live map and conclusion beside the selected chapter.
  function mountWarmReadingLayout(index) {
    const root=timelineStates[index]?.root?.querySelector('.timeline-controls');
    if(!root)return;
    const map=document.querySelector('[data-template-id="map-card"]');
    const organization=root.querySelector('.period-organization');
    if(map.parentElement!==root)organization.before(map);
    const conclusion=document.getElementById('period-conclusion');
    if(conclusion.parentElement!==root)root.querySelector('.history-discovery').before(conclusion);
  }
  function syncWarmSidebar(open) {
    const mobile=window.innerWidth<1100;
    const scrim=document.getElementById('sidebar-scrim');
    if(scrim)scrim.hidden=!(mobile&&open);
    const main=document.querySelector('.main-side');
    if(main)main.inert=mobile&&open;
  }
  function initializeWarmReadingLayout() {
    const scrim=document.createElement('button');
    scrim.type='button';scrim.id='sidebar-scrim';scrim.className='sidebar-scrim';
    scrim.hidden=true;scrim.tabIndex=-1;scrim.setAttribute('aria-label','Đóng thanh điều hướng');
    document.querySelector('.app-shell').append(scrim);
    scrim.addEventListener('click',()=>setSidebar(false));
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&layout.classList.contains('sidebar-open')){event.preventDefault();setSidebar(false);toggle.focus();}
    });
    toggle.addEventListener('click',()=>{if(window.innerWidth<1100&&layout.classList.contains('sidebar-open'))document.getElementById('close-sidebar').focus();});
    sidebar.querySelectorAll('[data-vntt-page],[data-view]').forEach(button=>button.addEventListener('click',()=>{if(window.innerWidth<1100)setSidebar(false);}));
    window.addEventListener('resize',()=>syncWarmSidebar(layout.classList.contains('sidebar-open')));
    syncWarmSidebar(layout.classList.contains('sidebar-open'));
    document.getElementById('go-first').textContent='Giai đoạn đầu tiên';
    document.getElementById('go-prev').textContent='Giai đoạn trước';
    document.getElementById('go-next').textContent='Giai đoạn tiếp theo';
    document.querySelectorAll('.article-view-page').forEach((article,index)=>{
      article.append(article.querySelector('.major-background'));
      const root=timelineStates[index].root;
      const organization=root.querySelector('.period-organization');
      organization.id=`period-organization-${index}`;
      const jumps=root.querySelector('.chapter-jumps');
      const peopleLink=document.createElement('a');
      peopleLink.href=`#${organization.id}`;peopleLink.textContent='Chính quyền và nhân vật';
      const events=jumps.querySelector('.jump-events'),map=jumps.querySelector('.lookup-map-link'),study=jumps.querySelector('.jump-study'),facts=jumps.querySelector('.jump-discovery'),result=jumps.querySelector('[href="#period-result-title"]');
      const mediaLink=jumps.querySelector('.jump-media');jumps.replaceChildren(...[events,map,peopleLink,study,mediaLink,result,facts].filter(Boolean));
    });
    // Keep the map itself ahead of its area figures and supporting metadata.
    document.getElementById('map').after(document.getElementById('territory-legend'));
    document.getElementById('territory-legend').after(document.getElementById('territory-area'));
    mountWarmReadingLayout(currentPage);
  }
