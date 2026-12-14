(()=>{
 if(document.getElementById('back-to-top'))return;
 const button=document.createElement('button');button.id='back-to-top';button.type='button';button.hidden=true;button.title='Lên đầu trang';button.setAttribute('aria-label','Lên đầu trang');button.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';document.body.append(button);
 const toast=document.getElementById('history-fact-toast'),layout=document.getElementById('site-layout');let frame=0;
 function update(){frame=0;button.hidden=window.scrollY<400||(window.innerWidth<=900&&layout?.classList.contains('sidebar-open'));const rect=toast&&!toast.hidden?toast.getBoundingClientRect():null;button.style.bottom=rect&&rect.height?`${Math.max(20,window.innerHeight-rect.top+12)}px`:'';}
 function schedule(){if(!frame)frame=requestAnimationFrame(update);}
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});
 if(toast){new ResizeObserver(schedule).observe(toast);new MutationObserver(schedule).observe(toast,{attributes:true,attributeFilter:['hidden','class']});}
 if(layout)new MutationObserver(schedule).observe(layout,{attributes:true,attributeFilter:['class']});
 button.addEventListener('click',()=>{document.getElementById('main-content')?.focus({preventScroll:true});window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});update();
})();
