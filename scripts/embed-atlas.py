import json,re,subprocess,sys
from pathlib import Path
repo=Path(__file__).resolve().parents[1];page=repo/'dist/index.html';h=page.read_text()
def once(old,new):
 global h
 assert h.count(old)==1,(old[:90],h.count(old))
 h=h.replace(old,new)
if 'id="atlas-options"' in h:
 h,n=re.subn(r'<section id="atlas-options"[\s\S]*?</section>',lambda _:(repo/'atlas-view.html').read_text().rstrip(),h);assert n==1
else:
 once('         <section id="territory-timeline"', '         '+(repo/'atlas-view.html').read_text()+'\n         <section id="territory-timeline"')
payload=json.dumps(json.loads((repo/'atlas-reference.json').read_text()),ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
tag='<script type="application/json" id="atlas-reference-data">'+payload+'</script>'
if 'id="atlas-reference-data"' in h:h,n=re.subn(r'<script type="application/json" id="atlas-reference-data">[\s\S]*?</script>',lambda _:tag,h);assert n==1
else:once('  <template id="timeline-template">','  '+tag+'\n  <template id="timeline-template">')
h=h.replace('let navigation=null,discoveries=null;','let navigation=null,discoveries=null,atlas=null;')
old="    if(!territoryBox)return;territorySvg.setAttribute('viewBox',territoryBox.join(' '));updateAdministrationLabels();"
if old+'atlas?.layout();' not in h:once(old,old+'atlas?.layout();')
marker='  periods.forEach((period,i)=>period.subperiods.forEach((subperiod,j)=>{'
if 'atlas?.render({year,mode,territory,administration,index,subperiod});' not in h:
 pos=h.index(marker);end=h.rfind('  }',0,pos);h=h[:end]+'    atlas?.render({year,mode,territory,administration,index,subperiod});\n'+h[end:]
old="document.getElementById('map-reset').addEventListener('click',()=>{if(activeTerritory)"
if old in h:once(old,"document.getElementById('map-reset').addEventListener('click',()=>{if(atlas){atlas.reset();return;}if(activeTerritory)")
# Shared label layout uses collision-aware callouts in both map modes.
pattern=r'  function updateAdministrationLabels\(\)\{[\s\S]*?(?=  function drawAdministration\(record\))'
h,n=re.subn(pattern,'  function updateAdministrationLabels(){layoutVietnamAdministrativeLabels();}\n',h);assert n==1
page.write_text(h)
p=repo/'scripts/embed-enhancements.py';s=p.read_text();s=s.replace("('warm-theme-styles','warm-theme.css')]","('warm-theme-styles','warm-theme.css'),('atlas-styles','atlas.css')]")
s=s.replace("'warm-theme.js','site-enhancements.js'","'warm-theme.js','atlas-app.js','site-enhancements.js'");p.write_text(s)
p=repo/'site-enhancements.js';s=p.read_text()
if 'atlas:atlas?.getState()' not in s:s=s.replace('studyView:state.studyView,box:', 'studyView:state.studyView,atlas:atlas?.getState(),box:')
if 'atlas?.restore(reading.atlas);' not in s:s=s.replace('    requestedMapMode=reading.mapMode;', '    atlas?.restore(reading.atlas);\n    requestedMapMode=reading.mapMode;')
if 'atlas=initializeHistoricalAtlas();' not in s:s=s.replace('  initializeWarmReadingLayout();','  initializeWarmReadingLayout();\n  atlas=initializeHistoricalAtlas();\n  updateMap(currentPage);')
p.write_text(s)
subprocess.run([sys.executable,str(repo/'scripts/embed-enhancements.py')],check=True)
print('Embedded regional atlas: geometry, dated layers, sources and controls.')
