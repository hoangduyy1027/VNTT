  // Position administrative labels in screen pixels, with callouts for small units.
  function layoutVietnamAdministrativeLabels(){
    if(!activeAdministration||!territoryBox||!administrationLabels.length)return;
    const rect=territorySvg.getBoundingClientRect(),[x,y,w,h]=territoryBox;
    const scale=Math.min((rect.width||710)/w,(rect.height||620)/h);
    if(!Number.isFinite(scale)||scale<=0)return;
    const screenWidth=w*scale,screenHeight=h*scale,marginX=Math.max(0,((rect.width||710)-screenWidth)/2),marginY=Math.max(0,((rect.height||620)-screenHeight)/2),occupied=[];
    const offsets=[[0,0],[0,-18],[0,18],[-42,0],[42,0],[-48,-20],[48,-20],[-48,20],[48,20],[0,-36],[0,36],[-75,-38],[75,-38],[-75,38],[75,38],[-95,0],[95,0],[0,-54],[0,54],[-90,-56],[90,-56],[-90,56],[90,56],[-120,-18],[120,-18],[-120,18],[120,18],[-140,-40],[140,-40],[-140,40],[140,40]];
    const ordered=[...administrationLabels].sort((a,b)=>(b.unit.id===selectedAdministrationUnit?1:0)-(a.unit.id===selectedAdministrationUnit?1:0)||b.unit.labelPriority-a.unit.labelPriority);
    for(const entry of ordered){
      const {unit,element}=entry,[px,py]=unit.point,cx=(px-x)*scale,cy=(py-y)*scale;
      const inside=px>=x&&px<=x+w&&py>=y&&py<=y+h;
      element.setAttribute('font-size',String(14/scale));element.style.strokeWidth=String(3/scale);
      let width=unit.name.length*8.4;
      try{const measured=element.getComputedTextLength?.();if(measured>0)width=measured*scale;}catch{}
      const half=width/2+5;
      let placement=null;
      if(inside)for(const [dx,dy]of offsets){
        const bx=cx+dx,by=cy+dy,box=[bx-half,by-10,bx+half,by+10];
        if(box[0]<3-marginX||box[2]>screenWidth+marginX-3||box[1]<3-marginY||box[3]>screenHeight+marginY-3)continue;
        if(occupied.some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1]))continue;
        placement={dx,dy,box};break;
      }
      if(!placement&&inside&&unit.id===selectedAdministrationUnit)placement={dx:0,dy:0,box:[cx-half,cy-10,cx+half,cy+10]};
      element.style.display=placement?'':'none';
      if(!entry.leader){
        entry.leader=document.createElementNS('http://www.w3.org/2000/svg','line');entry.leader.classList.add('admin-label-leader');entry.leader.setAttribute('aria-hidden','true');
        element.parentElement.querySelector('text').before(entry.leader);
      }
      entry.leader.style.display=placement&&(placement.dx||placement.dy)?'':'none';
      if(placement){
        const lx=px+placement.dx/scale,ly=py+placement.dy/scale;
        element.setAttribute('x',String(lx));element.setAttribute('y',String(ly));
        entry.leader.setAttribute('x1',String(px));entry.leader.setAttribute('y1',String(py));entry.leader.setAttribute('x2',String(lx));entry.leader.setAttribute('y2',String(ly));
        occupied.push(placement.box);
      }
    }
  }
  function ensureVietnamAdministrativeOverlay(record){
    if(!administrationHasGeometry(record))return false;
    if(!document.getElementById('administration-shapes')){
      const previousTerritory=activeTerritory,previousBox=territoryBox;
      activeAdministration=record;drawAdministration(record);
      activeTerritory=previousTerritory;territoryBox=previousBox;
      renderAdministrationUnitList();
    }
    // Prefer dated administrative geometry over coarser national reconstructions.
    for(const path of territorySvg.querySelectorAll('.territory-shape'))path.style.visibility='hidden';
    territorySvg.classList.toggle('admin-no-boundaries',!document.getElementById('administration-boundaries').checked);
    territorySvg.classList.toggle('admin-no-labels',!document.getElementById('administration-labels').checked);
    return true;
  }
