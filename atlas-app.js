  function initializeHistoricalAtlas() {
    const data=JSON.parse(document.getElementById('atlas-reference-data').textContent);
    if(data.schemaVersion!==1)throw Error('Unsupported atlas data');
    const study=JSON.parse(document.getElementById('atlas-study-data').textContent);
    const defaults={history:true,graticule:false,pointScope:'period',pointKind:'all',context:true,political:true,neighborAdmin:true,water:true,islands:true,terrain:true,labels:true,extent:'regional'};
    let preferences={...defaults},context=null,labelEntries=[],searchEntries=[],selected=null;
    const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
    const make=(parent,tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.append(e);return e;};
    const svg=(parent,tag,attrs={})=>{const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e;};
    const fmt=n=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:0}).format(n);
    const isPoint=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite);
    const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
    const sources={...data.sources,...study.sources};
    const pointKinds={capital:'Kinh đô / trung tâm chính quyền',archaeology:'Di chỉ khảo cổ',battle:'Chiến trường / chiến dịch',heritage:'Di tích và công trình',event:'Địa điểm sự kiện'};
    const xy=(lon,lat)=>[42*(lon-102),42*(24.7342858806-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))*180/Math.PI)];
    const pointDate=f=>f.dateLabel||(f.from===f.to?yearText(f.from):`${yearText(f.from)} – ${yearText(f.to)}`);
    const historyPoints=study.points.map(p=>({...p,point:xy(p.lon,p.lat),rank:1,historical:true}));
    const kinds={sea:'Biển và vịnh',island:'Đảo',archipelago:'Quần đảo',peak:'Đỉnh núi',terrain:'Địa hình',river:'Sông',lake:'Hồ',country:'Lãnh thổ láng giềng',admin:'Đơn vị hành chính láng giềng',vnadmin:'Đơn vị hành chính Việt Nam',vnterritory:'Phạm vi lãnh thổ Việt Nam theo mốc','country-reference':'Khu vực hiện nay · tham chiếu'};
    const host=$('atlas-options');
    const vnOptions=$('administration-display-options');$('atlas-vn-controls').append(vnOptions);
    for(const id of ['administration-boundaries','administration-labels'])$(id).addEventListener('change',()=>applyTerritoryView());
    for(const record of administrationLayers){
      const b=make($('atlas-vn-shortcuts'),'button',`${record.validYears[0]} · ${record.count} tỉnh, thành`);b.type='button';b.dataset.vnYear=String(record.validYears[0]);
      b.addEventListener('click',()=>{preferences.extent='vietnam';$('administration-boundaries').checked=true;$('administration-labels').checked=true;requestedMapMode='administration';navigateToYear(record.validYears[0],timelineStates[currentPage]);$('map-title').scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});
    }
    function viewForExtent(){return preferences.extent==='vietnam'?[-8,-10,360,730]:data[preferences.extent==='islands'?'islandsView':'regionalView'];}
    function updateVietnamControls(ctx){
      const geometry=administrationHasGeometry(ctx.administration);vnOptions.hidden=false;
      for(const id of ['administration-boundaries','administration-labels'])$(id).disabled=!geometry;
      $('atlas-vn-status').textContent=geometry?`${ctx.administration.count} tỉnh, thành · Mốc ${ctx.year}. Ranh giới và tên hiển thị ngay trên bản đồ; các nhãn gần nhau có đường nối định vị. Chọn một vùng hoặc tìm tên để xem rõ hơn.`:ctx.administration?.kind==='names-only'?`Mốc ${ctx.year} có danh mục tên đơn vị nhưng chưa có đủ dữ liệu ranh giới để đặt tên lên bản đồ. Có thể xem danh mục trong chế độ “Đơn vị hành chính”.`:`Chưa có địa giới Việt Nam được đối chiếu cho ${yearText(ctx.year)}. Chọn một mốc tư liệu bên dưới để xem ranh giới và tên tỉnh, thành.`;
      for(const b of $('atlas-vn-shortcuts').children)b.setAttribute('aria-pressed',String(Number(b.dataset.vnYear)===ctx.year));
    }
    const learningPlaces=make(host,'section','','atlas-learning-places');learningPlaces.id='atlas-learning-places';
    make(learningPlaces,'h4','Địa điểm trong bài học');const placeStatus=make(learningPlaces,'p','','atlas-place-status');placeStatus.id='atlas-place-status';placeStatus.setAttribute('role','status');
    const pointFilters=make(learningPlaces,'div','','atlas-point-filters');
    function placeSelect(label,id,options,key){const field=make(pointFilters,'label',label),select=make(field,'select');select.id=id;for(const [value,text]of options)make(select,'option',text).value=value;select.addEventListener('change',()=>{preferences[key]=select.value;if(context)render(context,true);});return select;}
    const pointScope=placeSelect('Phạm vi địa điểm','atlas-point-scope',[['period','Toàn bộ thời kỳ đang học'],['year','Tích lũy đến năm đang xem']],'pointScope');
    const pointKind=placeSelect('Loại địa điểm','atlas-point-kind',[['all','Tất cả loại địa điểm'],...Object.entries(pointKinds)],'pointKind');
    const placeList=make(learningPlaces,'div','','atlas-place-list');const coverage=make(host,'details','','atlas-period-coverage');coverage.id='atlas-period-coverage';make(coverage,'summary','Tư liệu bản đồ của cả 41 thời kỳ');const coverageBody=make(coverage,'div');
    function periodPoints(ctx){const p=periods[ctx.index].subperiods.indexOf(ctx.subperiod);return historyPoints.filter(f=>f.stage===ctx.index&&f.subperiods.includes(p));}
    function shownPoints(ctx){return !preferences.history?[]:periodPoints(ctx).filter(f=>(preferences.pointKind==='all'||f.kind===preferences.pointKind)&&(preferences.pointScope==='period'||f.from<=ctx.year));}
    function renderPlaces(ctx){const all=periodPoints(ctx),visible=shownPoints(ctx);placeStatus.textContent=`${visible.length}/${all.length} địa điểm · ${preferences.pointScope==='period'?'Bao quát cả thời kỳ; chọn ký hiệu để xem niên đại.':`Các địa điểm đã xuất hiện đến ${yearText(ctx.year)}.`}`;placeList.replaceChildren();
      for(const f of visible){const b=make(placeList,'button');b.type='button';make(b,'strong',f.name);make(b,'span',pointDate(f));b.addEventListener('click',()=>select(f,true));}
      if(!visible.length)make(placeList,'p',all.length?'Không có địa điểm khớp bộ lọc. Hãy chọn toàn thời kỳ hoặc mở lại lớp địa điểm.':'Chưa có vị trí đủ căn cứ để đặt ký hiệu cho bài này. Xem tư liệu và nguồn của thời kỳ.','atlas-empty');
      if(coverageBody.childElementCount)return;
      periods.forEach((st,si)=>{const group=make(coverageBody,'details');make(group,'summary',st.title);const table=make(group,'table'),head=make(make(table,'thead'),'tr');for(const label of ['Thời kỳ','Lãnh thổ','Hành chính','Địa điểm'])make(head,'th',label).scope='col';const body=make(table,'tbody');st.subperiods.forEach((sp,pi)=>{const row=make(body,'tr'),name=make(row,'th'),b=make(name,'button',sp.name);name.scope='row';b.type='button';b.addEventListener('click',()=>{showPage(si);renderSelection(si,recordIndexForYear(st.records,sp.start,sp),sp.start,sp);$('map-title').scrollIntoView({block:'start',behavior:'smooth'});});const years=availableYears(sp),outline=years.filter(y=>territoryAt(y)),admin=administrationRecords.filter(r=>r.validYears.some(y=>y>=sp.start&&y<=(sp.end??currentYear))),p=historyPoints.filter(f=>f.stage===si&&f.subperiods.includes(pi));make(row,'td',outline.length?'Có ở một số mốc · xem năm cụ thể':'Chưa đủ đường ranh đã đối chiếu');make(row,'td',admin.length?admin.some(administrationHasGeometry)?'Có ranh giới theo mốc':'Có danh mục tên':'Chưa có bộ địa giới phù hợp');make(row,'td',String(p.length));});});
    }
    const hud=make($('map'),'div','','atlas-hud');hud.setAttribute('aria-hidden','true');
    const north=make(hud,'span','','atlas-north');north.textContent='BẮC';const compass=svg(north,'svg',{viewBox:'0 0 24 34',width:20,height:29,'aria-hidden':'true'});svg(compass,'path',{d:'M12 1L21 29L12 23L3 29Z',fill:'currentColor'});const coords=make(hud,'span','','atlas-coordinates');const scale=make(hud,'span','','atlas-scale');
    const sceneNote=make($('map').parentElement,'p','','atlas-scene-note');$('map').after(sceneNote);
    const legend=make($('map').parentElement,'div','','atlas-legend');sceneNote.after(legend);
    legend.setAttribute('aria-label','Chú giải bản đồ');
    legend.after(learningPlaces);learningPlaces.after(coverage);
    const legendDetails=make(legend,'details','','atlas-symbols');make(legendDetails,'summary','Chú giải ký hiệu và cách đọc bản đồ');
    const legendTable=make(legendDetails,'table');const cap=make(legendTable,'caption','Ký hiệu dùng trong các lớp dữ liệu');
    const thead=make(legendTable,'thead'),hr=make(thead,'tr');for(const h of ['Ký hiệu','Ý nghĩa','Cách diễn giải'])make(hr,'th',h).scope='col';const tbody=make(legendTable,'tbody');
    function symbol(parent,kind){const g=svg(parent,'g',{class:'atlas-symbol-'+kind});
      if(kind==='capital'){svg(g,'circle',{r:6,cx:0,cy:0});svg(g,'circle',{r:2,cx:0,cy:0});}
      else if(kind==='battle'){svg(g,'path',{d:'M-5,-5L5,5M-5,5L5,-5',fill:'none'});}
      else if(kind==='archaeology')svg(g,'path',{d:'M0,-6L6,0L0,6L-6,0Z'});
      else if(kind==='heritage')svg(g,'path',{d:'M-5,5V-2L0,-6L5,-2V5Z'});
      else if(kind==='peak')svg(g,'path',{d:'M-5,4L0,-5L5,4Z'});
      else if(kind==='archipelago'){for(const [x,y]of [[-4,2],[1,-3],[5,3]])svg(g,'circle',{cx:x,cy:y,r:2});}
      else if(['river','border','estimate','admin'].includes(kind))svg(g,'path',{d:'M-9,0H9',class:'atlas-symbol-line'});
      else if(['land','water','terrain'].includes(kind))svg(g,'rect',{x:-8,y:-5,width:16,height:10});
      else svg(g,'circle',{r:4,cx:0,cy:0});return g;}
    for(const [kind,name,note]of [['land','Vùng Việt Nam theo nguồn','Tên và khoảng năm được ghi ở thẻ dữ liệu.'],['estimate','Đường ranh phục dựng','Ước tính học thuật; không xác nhận đầy đủ kiểm soát thực tế.'],['admin','Địa giới hành chính','Chỉ có ở mốc dữ liệu tương ứng.'],['border','Phạm vi láng giềng','Theo bản ghi; không dùng địa giới hiện nay cho thời cổ.'],...Object.entries(pointKinds).map(([k,n])=>[k,n,'Vị trí đại diện của địa điểm; xem niên đại khi chọn.']),['water','Biển, vịnh và hồ','Địa lý tham chiếu hiện nay.'],['river','Sông','Dòng chảy khái quát theo nguồn tự nhiên.'],['peak','Đỉnh núi','Điểm định vị; phóng to để đọc tên.'],['terrain','Dãy núi / vùng địa hình','Vùng tự nhiên khái quát.'],['island','Đảo','Ký hiệu không theo diện tích.'],['archipelago','Quần đảo','Cụm định vị; không phải đường biên biển.']]){const row=make(tbody,'tr'),cell=make(row,'td'),icon=svg(cell,'svg',{viewBox:'-12 -9 24 18',width:38,height:25,'aria-hidden':'true'});symbol(icon,kind);make(row,'th',name).scope='row';make(row,'td',note);}
    const featurePanel=make($('map').parentElement,'details','','atlas-feature-panel');legend.after(featurePanel);make(featurePanel,'summary','Tìm biển, đảo, núi và đơn vị hành chính trên bản đồ');
    const searchLabel=make(featurePanel,'label','Tên địa danh hoặc đơn vị');searchLabel.htmlFor='atlas-feature-search';
    const search=make(featurePanel,'input');search.id='atlas-feature-search';search.type='search';search.placeholder='Ví dụ: Hoàng Sa, Fansipan, Quảng Tây…';search.autocomplete='off';
    const searchStatus=make(featurePanel,'p','','atlas-search-status');searchStatus.setAttribute('role','status');
    const list=make(featurePanel,'div','','atlas-feature-list');
    const selectedPanel=make($('map').parentElement,'section','','atlas-selected');selectedPanel.id='atlas-selected';selectedPanel.hidden=true;selectedPanel.setAttribute('aria-label','Thông tin địa danh đang chọn');selectedPanel.setAttribute('aria-live','polite');featurePanel.after(selectedPanel);
    const areaPanel=make($('map').parentElement,'details','','atlas-neighbor-area');selectedPanel.after(areaPanel);make(areaPanel,'summary','Diện tích các lãnh thổ láng giềng theo năm');const areaBody=make(areaPanel,'div');
    const sourcePanel=make($('map').parentElement,'details','','atlas-source-panel');areaPanel.after(sourcePanel);make(sourcePanel,'summary','Nguồn của nền khu vực, địa danh và địa giới láng giềng');
    make(sourcePanel,'p','Đảo và quần đảo dùng ký hiệu định vị; kích thước ký hiệu không thể hiện diện tích đảo. Không nối các đảo thành đường biên biển. Nguồn phục dựng không xác nhận đầy đủ chủ quyền hay quyền kiểm soát thực tế ở từng năm.');
    const sourceList=make(sourcePanel,'ul');
    for(const [id,s]of Object.entries(sources)){const li=make(sourceList,'li');const a=make(li,'a',s.title);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';if(s.license)make(li,'span',' · '+s.license);if(s.note)make(li,'p',s.note);}
    const download=make(sourcePanel,'button','Tải dữ liệu tham chiếu');download.type='button';download.className='atlas-download';
    download.addEventListener('click',()=>{const blob=new Blob([JSON.stringify(data)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='vntt-atlas-reference.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    function sourceLink(parent,id){const source=sources[id];if(!source)return;const a=make(parent,'a',source.title);a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';}
    function visibleFeature(f){if(f.minYear&&context?.year<f.minYear)return false;if(f.kind==='country-reference')return preferences.context;return ['sea','river','lake'].includes(f.kind)?preferences.water:['island','archipelago'].includes(f.kind)?preferences.islands:['peak','terrain'].includes(f.kind)?preferences.terrain:true;}
    function wire(element,entry){element.dataset.atlasId=entry.id;element.setAttribute('tabindex','0');element.setAttribute('role','button');element.setAttribute('aria-label',entry.name);const title=svg(element,'title');title.textContent=entry.name;const activate=()=>{if(!administrationWasDragged)select(entry,false);};element.addEventListener('click',activate);element.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(entry,false);}});}
    function addLabel(group,entry,rank=2){const e=svg(group,'text',{x:entry.point[0],y:entry.point[1],class:'atlas-label atlas-label-'+entry.kind,'text-anchor':'middle','aria-hidden':'true'});e.textContent=entry.name;labelEntries.push({e,entry,rank});}
    function featureGroup(group,f){
      const g=svg(group,'g',{class:'atlas-feature atlas-feature-'+f.kind});
      svg(g,'circle',{r:11,cx:0,cy:0,class:'atlas-feature-hit'});
      if(f.historical)symbol(g,f.kind);
      else if(f.kind==='archipelago')symbol(g,'archipelago');
      else if(f.kind==='peak')svg(g,'path',{d:'M-4,3 L0,-4 L4,3 Z',class:'atlas-point-mark'});
      else if(['island','archipelago','terrain'].includes(f.kind))svg(g,'circle',{cx:0,cy:0,r:f.kind==='archipelago'?4:3,class:'atlas-point-mark'});
      else if(f.kind==='sea'||f.kind==='river'||f.kind==='lake'){/* labeled area / line */}
      g.dataset.point=f.point.join(',');wire(g,f);return g;
    }
    function matchingNeighbors(year){return data.neighborSnapshots.filter(r=>r.year===year);}
    function historyFor(ctx){
      if(!preferences.political||!ctx.territory||territoryReviewForYear(ctx.year)||(ctx.year>=1592&&ctx.year<=1594))return [];
      const snapshots=new Set(matchingNeighbors(ctx.year).map(r=>r.iso));
      return data.neighborReconstructions.filter(r=>ctx.year>=r.from&&ctx.year<=r.to&&!(snapshots.has('CHN')&&r.entity==="People's Republic of China")&&!(snapshots.has('LAO')&&r.entity==='Communist Laos')&&!(snapshots.has('KHM')&&r.entity==='Kingdom of Cambodia')&&!(snapshots.has('THA')&&r.entity==='Kingdom of Thailand'));
    }
    function renderStatus(ctx,snapshots,histories){
      $('atlas-year-badge').textContent=yearText(ctx.year);
      const ul=$('atlas-status-list');ul.replaceChildren();
      const vn=administrationHasGeometry(ctx.administration)
        ?`${ctx.administration.count} đơn vị có ranh giới`
        :ctx.mode==='administration'
          ?ctx.administration?.kind==='names-only'?'Có tên đơn vị; chưa có ranh giới':'Chưa có ranh giới hành chính đúng mốc'
          :ctx.territory?ctx.territory.kind==='estimate'?'Lãnh thổ phục dựng · ước tính':'Lãnh thổ theo mốc dữ liệu':'Chưa đủ tư liệu lãnh thổ cho mốc này';
      make(ul,'li','Việt Nam: '+vn+'.');
      make(ul,'li',histories.length?`Láng giềng: ${histories.length} phạm vi phục dựng học thuật theo bản ghi cùng năm; đường ranh khái quát và còn bất định.`:'Láng giềng: chưa bật hoặc chưa đủ cơ sở để tô lãnh thổ lịch sử cùng năm. Nền đất liền vẫn dùng để định vị.');
      make(ul,'li',snapshots.length?`Địa giới láng giềng: ${snapshots.map(r=>`${r.name} (${r.year})`).join(', ')}. Chỉ một phần khu vực được hiển thị; số đơn vị trong khung không phải tổng số của cả nước.`:'Địa giới láng giềng: chưa có bộ ranh giới cùng mốc trong dữ liệu đã rà soát; không dùng địa giới của năm khác.');
      make(ul,'li','Biển, đảo, sông hồ, núi: địa lý tham chiếu hiện nay, không phải bản đồ tự nhiên phục dựng của thời kỳ cổ.');
      const shortcuts=$('atlas-snapshot-shortcuts');shortcuts.replaceChildren();make(shortcuts,'p','Mốc có tư liệu địa giới láng giềng:');
      for(const y of [...new Set(data.neighborSnapshots.map(r=>r.year))]){const b=make(shortcuts,'button',`${y} · ${data.neighborSnapshots.filter(r=>r.year===y).map(r=>r.name).join(', ')}`);b.type='button';b.addEventListener('click',()=>{requestedMapMode='administration';navigateToYear(y,timelineStates[currentPage]);});}
    }
    function renderAreas(ctx,histories){
      areaBody.replaceChildren();make(areaBody,'p','Các số liệu dưới đây là diện tích toàn bộ quốc gia hoặc chính quyền theo nguồn, không phải phần diện tích đang nằm trong khung nhìn. Không cộng các chính quyền chồng lấn.');
      const stats=data.areaStatistics.filter(r=>r.year===ctx.year);const names={CHN:'Trung Quốc',LAO:'Lào',KHM:'Campuchia',THA:'Thái Lan'};
      if(stats.length){for(const r of stats){const row=make(areaBody,'p','','atlas-area-row');make(row,'span',names[r.iso]+' · '+r.year);make(row,'strong',fmt(r.valueKm2)+' km²');}make(areaBody,'p','Diện tích bề mặt theo World Bank / FAO, không bao gồm vùng biển.');sourceLink(areaBody,'wb');}
      else if(histories.length){for(const r of histories){const row=make(areaBody,'p','','atlas-area-row');make(row,'span',r.name+' · ước tính');make(row,'strong','≈ '+fmt(r.areaKm2)+' km²');}sourceLink(areaBody,'clio');}
      else make(areaBody,'p','Chưa có số liệu diện tích phù hợp cho năm đang xem.');
    }
    function renderSearch(){
      const q=norm(search.value.trim()),entries=searchEntries.filter(e=>norm(e.name+' '+(e.country||'')+' '+(e.sourceName||'')).includes(q));
      list.replaceChildren();searchStatus.textContent=`${entries.length} địa danh / đơn vị trong các lớp hiện có${entries.length>40?' · Hiển thị 40 kết quả đầu; nhập tên để tìm cụ thể.':''}`;
      for(const e of entries.slice(0,40)){const b=make(list,'button');b.type='button';make(b,'span',e.name);make(b,'small',e.country||kinds[e.kind]||'Địa danh');b.addEventListener('click',()=>select(e,true));}
      if(!entries.length)make(list,'p','Chưa có địa danh phù hợp trong dữ liệu của mốc này. Hãy thử từ khóa khác hoặc kiểm tra các lớp đang bật.');
    }
    function select(entry,zoom){
      const selectionOrigin=document.activeElement;selected=entry.id;selectedPanel.replaceChildren();selectedPanel.hidden=false;
      const close=make(selectedPanel,'button','Đóng');close.type='button';close.className='atlas-close-selected';close.addEventListener('click',()=>{selected=null;selectedPanel.hidden=true;if(selectionOrigin?.isConnected&&!selectionOrigin.closest('[hidden]'))selectionOrigin.focus?.({preventScroll:true});});
      make(selectedPanel,'h3',entry.name);make(selectedPanel,'p',(pointKinds[entry.kind]||kinds[entry.kind]||'Địa danh')+(entry.country?' · '+entry.country:''));
      if(entry.historical){make(selectedPanel,'p',pointDate(entry),'atlas-selected-date');make(selectedPanel,'p',entry.note);make(selectedPanel,'p',`Độ chính xác vị trí: ${entry.locationPrecision.replace(/[.。]+$/,'')}. Ký hiệu định vị không biểu diễn phạm vi kiểm soát hay ranh giới.`);for(const id of entry.sourceIds)sourceLink(selectedPanel,id);if(zoom){territoryBox=[entry.point[0]-90,entry.point[1]-95,180,190];applyTerritoryView();}}
      else if(entry.kind==='vnadmin'){make(selectedPanel,'p',`${entry.record.title} · ${administrationQuality(entry.record)}`);const a=make(selectedPanel,'a',entry.record.source);a.href=entry.record.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';selectAdministrationUnit(entry.unit.id,zoom);}
      else{
        make(selectedPanel,'p',entry.kind==='admin'?`Địa giới khái quát theo mốc ${entry.year}. Tên gốc: ${entry.sourceName}.`:entry.kind==='country'?`Phục dựng học thuật · ${yearText(context.year)} · Ước tính; không xác nhận đầy đủ quyền kiểm soát thực tế.`:entry.note);
        if(Number.isFinite(entry.areaGeometryKm2))make(selectedPanel,'p','Diện tích tính từ hình học đầy đủ của đơn vị: ≈ '+fmt(entry.areaGeometryKm2)+' km². Đây là ước tính từ dữ liệu, không phải thống kê diện tích chính thức.');
        if(Number.isFinite(entry.areaKm2))make(selectedPanel,'p','Diện tích toàn bộ chính quyền theo nguồn phục dựng: ≈ '+fmt(entry.areaKm2)+' km²; không phải phần đang hiện trong khung.');
        if(entry.nameNote)make(selectedPanel,'p',entry.nameNote);sourceLink(selectedPanel,entry.sourceId);if(entry.relatedSourceId)sourceLink(selectedPanel,entry.relatedSourceId);
        if(zoom){const b=entry.bounds||[entry.point[0]-60,entry.point[1]-70,120,140],width=Math.max(80,b[2]*1.4,b[3]*1.1);territoryBox=[b[0]+b[2]/2-width/2,b[1]+b[3]/2-width*.6,width,width*1.2];applyTerritoryView();}
      }
      if(zoom){$('map').scrollIntoView({block:'center',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
      for(const e of territorySvg.querySelectorAll('[data-atlas-id]'))e.classList.toggle('atlas-is-selected',e.dataset.atlasId===selected);
    }
    function layout(){
      if(!territoryBox||!context)return;
      const [x,y,w,h]=territoryBox,rect=territorySvg.getBoundingClientRect(),s=Math.min((rect.width||900)/w,(rect.height||650)/h);
      if(!Number.isFinite(s)||s<=0)return;
      for(const e of territorySvg.querySelectorAll('[data-point]')){const [px,py]=e.dataset.point.split(',').map(Number);e.setAttribute('transform',`translate(${px},${py}) scale(${1/s})`);}
      const occupied=[];
      if(!territorySvg.classList.contains('admin-no-labels'))for(const {unit,element}of administrationLabels){if(element.style.display==='none')continue;const px=Number(element.getAttribute('x')),py=Number(element.getAttribute('y')),half=unit.name.length*3.8+5;occupied.push([(px-x)*s-half,(py-y)*s-10,(px-x)*s+half,(py-y)*s+10]);}
      const ordered=[...labelEntries].sort((a,b)=>(a.entry.id===selected?-1:b.entry.id===selected?1:a.rank-b.rank));
      for(const {e,entry,rank}of ordered){const [px,py]=entry.point,large=entry.id==='bien-dong',size=large?17:14;
        const half=Math.min(160,entry.name.length*(large?4.7:3.9))+4,cx=(px-x)*s,cy=(py-y)*s,offset=['sea','terrain','river','lake','country','country-reference','vnterritory'].includes(entry.kind)?0:-12;
        const b=[cx-half,cy+offset-10,cx+half,cy+offset+9];const hit=occupied.some(a=>b[0]<a[2]&&b[2]>a[0]&&b[1]<a[3]&&b[3]>a[1]);
        const visible=preferences.labels&&px>=x&&px<=x+w&&py>=y&&py<=y+h&&(!hit||entry.id===selected)&&(rank<4||w<600);
        e.style.display=visible?'':'none';e.setAttribute('font-size',String(size/s));e.setAttribute('stroke-width',String(3/s));e.setAttribute('dy',String(offset/s));if(visible)occupied.push(b);
      }
      const mercDegree=24.7342858806-(y+h/2)/42,lat=(2*Math.atan(Math.exp(mercDegree*Math.PI/180))-Math.PI/2)*180/Math.PI;
      const kmPerUnit=111.32*Math.cos(lat*Math.PI/180)/42,pixelsPerKm=s/kmPerUnit,target=110/pixelsPerKm,power=10**Math.floor(Math.log10(target));
      const distance=[1,2,5,10].map(a=>a*power).filter(a=>a<=target).at(-1)||power;const centerLon=102+(x+w/2)/42;coords.textContent=`Tâm khung ≈ ${Math.abs(lat).toFixed(1)}°${lat>=0?'B':'N'} · ${Math.abs(centerLon).toFixed(1)}°${centerLon>=0?'Đ':'T'}`;scale.title='Thước tỉ lệ xấp xỉ tại tâm khung nhìn';scale.textContent='≈ '+fmt(distance)+' km';scale.style.width=Math.max(35,Math.min(180,distance*pixelsPerKm))+'px';
    }
    function render(ctx,preserve=false){
      const previousSelected=preserve?selected:null;context=ctx;labelEntries=[];searchEntries=[];selected=null;selectedPanel.hidden=true;
      for(const e of territorySvg.querySelectorAll('[data-atlas-scene]'))e.remove();
      territoryMap.hidden=false;territoryControls.hidden=false;
      const vnGeometry=ensureVietnamAdministrativeOverlay(ctx.administration);
      const dated=vnGeometry||(ctx.mode==='territory'&&Boolean(ctx.territory));
      territorySvg.classList.toggle('atlas-reference-only',!dated);territorySvg.setAttribute('role','group');territorySvg.setAttribute('aria-label',`${dated?'Bản đồ theo mốc và nền tham chiếu':'Bản đồ địa lý tham chiếu; chưa có ranh giới lịch sử'} · ${yearText(ctx.year)}`);
      if(!preserve||!territoryBox)territoryBox=[...viewForExtent()];
      const base=svg(territorySvg,'g',{'data-atlas-scene':'base',class:'atlas-base'});territorySvg.insertBefore(base,territorySvg.firstChild);
      svg(base,'rect',{x:-126,y:-100,width:840,height:1000,class:'atlas-ocean'});
      if(preferences.context)svg(base,'path',{d:data.land.path,class:'atlas-land','fill-rule':'evenodd'});
      if(preferences.terrain)for(const r of data.terrain)svg(base,'path',{d:r.path,class:'atlas-terrain-region','fill-rule':'evenodd'});
      const histories=preferences.context?historyFor(ctx):[],snapshots=preferences.context?matchingNeighbors(ctx.year):[];
      if(preferences.graticule){const grid=svg(base,'g',{class:'atlas-graticule','aria-hidden':'true'});for(let lon=100;lon<=118;lon+=2){const a=xy(lon,6),b=xy(lon,26);svg(grid,'path',{d:`M${a}L${b}`});}for(let lat=6;lat<=26;lat+=2){const a=xy(99,lat),b=xy(119,lat);svg(grid,'path',{d:`M${a}L${b}`});}}
      const backdrop=svg(base,'g',{class:'atlas-polities'});
      for(const r of histories){const entry={...r,kind:'country'},g=svg(backdrop,'g');const p=svg(g,'path',{d:r.path,class:'atlas-context-polity','fill-rule':'evenodd'});wire(g,entry);addLabel(svg(base,'g'),entry,1);searchEntries.push(entry);}
      for(const r of snapshots){
        if(preferences.political)svg(backdrop,'path',{d:r.path,class:'atlas-context-country','fill-rule':'evenodd'});
        if(preferences.neighborAdmin){for(const u of r.units){const entry={...u,kind:'admin',country:r.name,year:r.year},g=svg(backdrop,'g');svg(g,'path',{d:u.path,class:'atlas-neighbor-unit','fill-rule':'evenodd'});wire(g,entry);searchEntries.push(entry);}}
      }
      const foreground=svg(territorySvg,'g',{'data-atlas-scene':'foreground',class:'atlas-foreground'}),labels=svg(foreground,'g',{class:'atlas-reference-labels'});
      if(preferences.water){for(const r of data.rivers)svg(foreground,'path',{d:r.path,class:'atlas-river'});for(const l of data.lakes)svg(foreground,'path',{d:l.path,class:'atlas-lake'});}
      const isoNames={CHN:["People's Republic of China"],LAO:['Communist Laos'],KHM:['Kingdom of Cambodia',"People's Republic of Kampuchea",'Khmer Rouge'],THA:['Kingdom of Thailand']};
      for(const f of data.features){if(!visibleFeature(f)||(f.kind==='country-reference'&&(snapshots.some(r=>r.iso===f.iso)||histories.some(r=>isoNames[f.iso]?.includes(r.entity)))))continue;featureGroup(foreground,f);addLabel(labels,f,f.kind==='country-reference'?.5:f.rank??2);searchEntries.push(f);}
      for(const r of snapshots){
        const country={id:'country-'+r.iso,name:r.name,kind:'country',point:r.point,sourceId:r.sourceId,note:'Địa danh khu vực hiện nay; ranh giới chỉ dùng cho mốc dữ liệu.'};addLabel(labels,country,.5);
        if(preferences.neighborAdmin)for(const u of r.units)addLabel(labels,{...u,kind:'admin'},4);
      }
      if(vnGeometry)for(const u of ctx.administration.units)searchEntries.unshift({id:'vn-'+u.id,name:u.name,kind:'vnadmin',point:u.point,bounds:u.bounds,unit:u,record:ctx.administration,country:'Việt Nam'});
      if(ctx.mode==='territory'&&ctx.territory&&!vnGeometry)for(const layer of ctx.territory.layers){const point=data.targetLabels?.[layer.id];if(!isPoint(point))continue;const entry={id:'vn-territory-'+layer.id,name:ctx.territory.kind==='snapshot'?'Việt Nam':displayTerritoryLabel(layer,ctx.year).replace(' · phục dựng',''),kind:'vnterritory',point,sourceId:'clio',note:ctx.territory.kind==='estimate'?'Tên và phạm vi theo bản phục dựng ước tính; xem nguồn lãnh thổ Việt Nam ngay bên dưới.':'Tên và phạm vi theo bộ dữ liệu GSO/OCHA mốc 2025; xem nguồn lãnh thổ ngay bên dưới.'};addLabel(labels,entry,.6);}
      for(const f of shownPoints(ctx)){featureGroup(foreground,f);addLabel(labels,f,1);searchEntries.unshift(f);}
      renderPlaces(ctx);
      // Keep all labels above their geometry, while preserving original VN interaction.
      foreground.append(labels);
      sceneNote.textContent=dated?'Vùng tô đậm: dữ liệu Việt Nam theo mốc. Nền và địa danh tự nhiên: tham chiếu hiện nay. Đường ranh phục dựng láng giềng có nét đứt; ký hiệu đảo không theo tỉ lệ. Phóng to để đọc thêm nhãn tên.':'Đang hiển thị nền địa lý tham chiếu. Chưa tô lãnh thổ hoặc địa giới Việt Nam cho mốc chưa đủ tư liệu; xem thông báo dữ liệu phía trên.';
      if(preferences.history)sceneNote.textContent+=' Địa điểm học tập hiển thị theo bộ lọc thời gian riêng của lớp địa điểm.';
      renderStatus(ctx,snapshots,histories);renderAreas(ctx,histories);renderSearch();updateVietnamControls(ctx);syncControls();applyTerritoryView();
      if(previousSelected){const entry=searchEntries.find(f=>f.id===previousSelected);if(entry)select(entry,false);}
    }
    function syncControls(){pointScope.value=preferences.pointScope;pointKind.value=preferences.pointKind;for(const e of host.querySelectorAll('[data-atlas-layer]'))e.checked=preferences[e.dataset.atlasLayer];for(const e of host.querySelectorAll('[data-atlas-extent]'))e.setAttribute('aria-pressed',String(preferences.extent===e.dataset.atlasExtent));}
    for(const input of host.querySelectorAll('[data-atlas-layer]'))input.addEventListener('change',()=>{preferences[input.dataset.atlasLayer]=input.checked;if(context)render(context,true);});
    for(const button of host.querySelectorAll('[data-atlas-extent]'))button.addEventListener('click',()=>{preferences.extent=button.dataset.atlasExtent;reset();syncControls();});
    search.addEventListener('input',renderSearch);
    function reset(){territoryBox=[...viewForExtent()];applyTerritoryView();}
    function restore(value){preferences={...defaults};if(value&&typeof value==='object'){for(const key of Object.keys(defaults))if(typeof value[key]===typeof defaults[key])preferences[key]=value[key];if(!['regional','islands','vietnam'].includes(preferences.extent))preferences.extent='regional';if(!['period','year'].includes(preferences.pointScope))preferences.pointScope='period';if(!['all',...Object.keys(pointKinds)].includes(preferences.pointKind))preferences.pointKind='all';}syncControls();}
    if(typeof ResizeObserver==='function')new ResizeObserver(()=>layout()).observe(territoryMap);
    window.addEventListener('resize',layout);
    return {render,layout,reset,getState:()=>({...preferences}),restore};
  }
