import json,re,subprocess,sys
from pathlib import Path
repo=Path(__file__).resolve().parents[1];page=repo/'dist/index.html';html=page.read_text()
def once(old,new):
 global html
 assert html.count(old)==1,(old[:100],html.count(old))
 html=html.replace(old,new)
if 'id="view-home"' not in html:
 once('      <div id="view-vntt"', (repo/'beginner-view.html').read_text()+'      <div id="view-vntt"')
else:
 html,n=re.subn(r'      <section id="view-home"[\s\S]*?(?=      <div id="view-vntt")',lambda _:(repo/'beginner-view.html').read_text(),html);assert n==1
if 'data-view="home"' not in html:
 once('      <nav aria-label="Menu điều hướng">','      <nav aria-label="Menu điều hướng">\n       <button type="button" data-view="home" data-template-id="nav-home" class="canva-button nav-choice" style="font-size: 13px;">Tổng quan</button>')
if 'id="go-overview"' not in html:
 once('        <button id="go-first"','        <button id="go-overview" type="button" class="canva-button quiet-button">Tổng quan sáu giai đoạn</button>\n        <button id="go-first"')
data=json.loads((repo/'beginner-content.json').read_text());payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
tag='<script type="application/json" id="beginner-content-data">'+payload+'</script>'
if 'id="beginner-content-data"' in html:
 html,n=re.subn(r'<script type="application/json" id="beginner-content-data">[\s\S]*?</script>',lambda _:tag,html);assert n==1
else:once('  <template id="timeline-template">','  '+tag+'\n  <template id="timeline-template">')
if 'learning=null' not in html:
 once('let navigation=null,discoveries=null,atlas=null;','let navigation=null,discoveries=null,atlas=null,learning=null;')
old='    if (mapReady && index === currentPage) updateMap(index);'
if old+'\n    learning?.onSelection(index,subperiod);' not in html:once(old,old+'\n    learning?.onSelection(index,subperiod);')
old="    updateMap(currentPage);document.getElementById('main-content').scrollIntoView({block:'start',behavior:'smooth'});"
if '    learning?.onPage(currentPage);' not in html:once(old,old+'\n    learning?.onPage(currentPage);')
old='    atlas?.render({year,mode,territory,administration,index,subperiod});'
if old+'\n    learning?.paintMap();' not in html:once(old,old+'\n    learning?.paintMap();')
old="  const navTranslations={vi:['Vietnam Through Time','Ôn tập','Cá nhân','Cài đặt'],en:['Vietnam Through Time','Review','Profile','Settings']};"
if old in html:
 once(old,"  const navTranslations={vi:{home:'Tổng quan',vntt:'Vietnam Through Time',review:'Ôn tập',profile:'Cá nhân',settings:'Cài đặt'},en:{home:'Overview',vntt:'Vietnam Through Time',review:'Review',profile:'Profile',settings:'Settings'}};")
 once('    [vnttToggle,...otherButtons].forEach((button,index)=>{button.textContent=navTranslations[language.value][index]});',"    const labels=navTranslations[language.value]||navTranslations.vi;vnttToggle.textContent=labels.vntt;otherButtons.forEach(button=>button.textContent=labels[button.dataset.view]);")
page.write_text(html)
subprocess.run([sys.executable,str(repo/'scripts/embed-enhancements.py')],check=True)
print('Embedded beginner overview, glossary, lesson learning loop and basic map presentation.')
