  function normalizeReadingNavigation(value={}){
    const validYear=Number.isInteger(value.year)&&value.year!==0&&value.year>=periods[0].min&&value.year<=currentYear;
    let stage=Number.isInteger(value.stage)&&value.stage>=0&&value.stage<periods.length?value.stage:validYear?periods.findLastIndex(p=>value.year>=p.min&&value.year<=p.max):0;
    if(stage<0)stage=0;const major=periods[stage];
    let position=Number.isInteger(value.period)&&major.subperiods[value.period]?value.period:0,subperiod=major.subperiods[position];
    let year=validYear&&value.year>=major.min&&value.year<=major.max?value.year:Math.max(major.min,subperiod.start);
    if(year<subperiod.start||(subperiod.end!==null&&year>subperiod.end)){subperiod=matchingSubperiods(stage,year)[0]||major.subperiods[0];position=major.subperiods.indexOf(subperiod);}
    const nearest=recordIndexForYear(major.records,year,subperiod),candidate=Number.isInteger(value.record)&&value.record>=0&&value.record<major.records.length?value.record:nearest;
    const record=major.records[candidate]?.year===year||candidate===nearest?candidate:nearest;
    return {...value,stage,period:position,year,record,mapMode:['territory','administration'].includes(value.mapMode)?value.mapMode:null,studyView:['related','topics','comparisons','confusions'].includes(value.studyView)?value.studyView:'related'};
  }
  function navigationVisibleDetails(){const view=views.find(v=>!v.hidden);return view?[...view.querySelectorAll('details')].filter(node=>!node.closest('[hidden]')):[];}
  function navigationReadSnapshot(){
    const state=timelineStates[currentPage],view=views.find(v=>!v.hidden)?.id.replace('view-','')||'vntt';
    return {layoutVersion:2,view,reading:{stage:currentPage,period:periods[currentPage].subperiods.indexOf(state.mapSubperiod),year:state.mapYear,record:state.selected,mapMode:requestedMapMode,studyView:state.studyView,atlas:atlas?.getState(),box:Array.isArray(territoryBox)?[...territoryBox]:null,adminUnit:selectedAdministrationUnit,adminSearch:administrationSearch.value,boundaries:document.getElementById('administration-boundaries').checked,labels:document.getElementById('administration-labels').checked},learning:learning?.getState(),review:reviewApp.getNavigationState(),facts:discoveries?.getState()||[],details:navigationVisibleDetails().flatMap((node,index)=>node.open?[index]:[])};
  }
  function navigationActivateView(view){
    if(view==='vntt'){showPage(currentPage);return;}
    const button=otherButtons.find(b=>b.dataset.view===view);if(!button){showPage(currentPage);return;}
    views.forEach(node=>node.hidden=node.id!=='view-'+view);otherButtons.forEach(node=>{node.classList.toggle('selected',node===button);if(node===button)node.setAttribute('aria-current','page');else node.removeAttribute('aria-current');});vnttToggle.classList.remove('selected');pageButtons.forEach(node=>{node.classList.remove('selected');node.removeAttribute('aria-current');});
  }
  function navigationRestoreSnapshot(value={}){
    const reading=normalizeReadingNavigation(value.reading||{}),stage=reading.stage,state=timelineStates[stage],subperiod=periods[stage].subperiods[reading.period];
    atlas?.restore(reading.atlas);
    requestedMapMode=reading.mapMode;showPage(stage);renderSelection(stage,reading.record,reading.year,subperiod);state.studyView=reading.studyView;state.studyKey=null;renderDeepStudy(state,stage,subperiod);
    administrationSearch.value=typeof reading.adminSearch==='string'?reading.adminSearch.slice(0,120):'';renderAdministrationUnitList();
    for(const [id,key,className] of [['administration-boundaries','boundaries','admin-no-boundaries'],['administration-labels','labels','admin-no-labels']])if(typeof reading[key]==='boolean'){document.getElementById(id).checked=reading[key];territorySvg.classList.toggle(className,!reading[key]);}
    if(typeof reading.adminUnit==='string'&&activeAdministration?.units.some(unit=>unit.id===reading.adminUnit))selectAdministrationUnit(reading.adminUnit);
    if(Array.isArray(reading.box)&&reading.box.length===4&&reading.box.every(Number.isFinite)&&reading.box[2]>0&&reading.box[3]>0){territoryBox=[...reading.box];applyTerritoryView();}
    reviewApp.restoreNavigationState(value.review||{screen:'setup'});discoveries?.restoreState(value.facts||[]);learning?.restoreState(value.learning);navigationActivateView(['home','vntt','review','profile','settings'].includes(value.view)?value.view:'home');learning?.renderHome();dismissSidebar();
  }
  const experiencePreferences=initializeExperiencePreferences();
  initializeWarmReadingLayout();
  atlas=initializeHistoricalAtlas();
  updateMap(currentPage);
  learning=initializeBeginnerLearning();
  media=initializeHistoricalMedia();
  for(let index=0;index<periods.length;index++){const sp=timelineStates[index].mapSubperiod;media.render(timelineStates[index].root.querySelector('.history-media'),{stage:index,period:periods[index].subperiods.indexOf(sp)});}
  discoveries=initializeHistoricalDiscoveries({stages:periods,sources:historicalReview.sources});
  for(let index=0;index<periods.length;index++){const state=timelineStates[index],sp=state.mapSubperiod;discoveries.setContext(state.root.querySelector('.history-discovery'),{stage:index,from:sp.start,to:sp.end??currentYear});}
  discoveries.setContext(document.getElementById('review-discovery'),{stage:null});
  discoveries.setContext(document.getElementById('review-results-discovery'),{stage:null});
  navigation=initializeVNTTNavigation({read:navigationReadSnapshot,restore:navigationRestoreSnapshot,normalizeReading:normalizeReadingNavigation,restoreDetails(indices){const open=new Set(Array.isArray(indices)?indices:[]);navigationVisibleDetails().forEach((node,index)=>node.open=open.has(index));}});
  initializeHistoricalFactToast({facts:historicalFacts.facts,previousIds:historicalFacts.previousFactIds,sources:historicalReview.sources,context:()=>learning?.getFactContext(),enabled:()=>experiencePreferences.factCards(),suppressed:()=>!document.getElementById('view-review').hidden&&!document.getElementById('review-session').hidden||window.innerWidth<1100&&layout.classList.contains('sidebar-open')||Boolean(document.querySelector('dialog[open]'))});

  initializeEditorialInterface();
