import json,re
from pathlib import Path
repo=Path(__file__).resolve().parents[1]
page=repo/'dist/index.html';html=page.read_text()
def once(old,new):
 global html
 assert html.count(old)==1,(old[:90],html.count(old))
 html=html.replace(old,new)
if 'let navigation=null,discoveries=null' not in html:
 once('  let mapReady = false;','  let navigation=null,discoveries=null;\n  let mapReady = false;')
if 'class="history-discovery"' not in html:
 once('     <div class="study-results"></div>\n    </section>\n   </div>\n  </template>','     <div class="study-results"></div>\n    </section>\n    <section class="history-discovery" aria-label="Khám phá thêm lịch sử Việt Nam và thế giới"></section>\n   </div>\n  </template>')
 once('      <a class="jump-study" hidden>Học sâu và so sánh</a>','      <a class="jump-study" hidden>Học sâu và so sánh</a>\n      <a class="jump-discovery">Kho fact lịch sử</a>')
 once("    root.querySelector('.deep-study').id = `period-study-${index}`;","    root.querySelector('.deep-study').id = `period-study-${index}`;\n    root.querySelector('.history-discovery').id = `period-discoveries-${index}`;\n    root.querySelector('.jump-discovery').href = `#period-discoveries-${index}`;")
 once('    renderDeepStudy(state,index,subperiod);','    renderDeepStudy(state,index,subperiod);\n    discoveries?.setContext(root.querySelector(\'.history-discovery\'),{stage:index,from:subperiod.start,to:subperiod.end??currentYear});')
if 'navigation?.prepare();\n    const state = timelineStates[index];' not in html:
 once('  function renderSelection(index, recordIndex, requestedYear = null, selectedSubperiod = null) {\n    const state = timelineStates[index];','  function renderSelection(index, recordIndex, requestedYear = null, selectedSubperiod = null) {\n    navigation?.prepare();\n    const state = timelineStates[index];')
 once('    if (mapReady && index === currentPage) updateMap(index);','    if (mapReady && index === currentPage) updateMap(index);\n    navigation?.queue();')
 once('  function showPage(index){\n    currentPage=', '  function showPage(index){\n    navigation?.prepare();\n    currentPage=')
 once("    updateMap(currentPage);document.getElementById('main-content').scrollIntoView({block:'start',behavior:'smooth'});","    updateMap(currentPage);document.getElementById('main-content').scrollIntoView({block:'start',behavior:'smooth'});\n    navigation?.queue();")
data=json.loads((repo/'historical-facts.json').read_text());payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
tag='<script type="application/json" id="historical-facts-data">'+payload+'</script>'
if 'id="historical-facts-data"' in html:
 html,n=re.subn(r'<script type="application/json" id="historical-facts-data">[\s\S]*?</script>',lambda _:tag,html);assert n==1
else:
 once('  <template id="timeline-template">','  '+tag+'\n  <template id="timeline-template">')
if 'const historicalFacts=JSON.parse' not in html:
 once('  const currentYear = new Date().getFullYear();',"  const historicalFacts=JSON.parse(document.getElementById('historical-facts-data').textContent);\n  Object.assign(historicalReview.sources,historicalFacts.sources);\n  const currentYear = new Date().getFullYear();")
html=html.replace('<a class="jump-discovery">Kho fact lịch sử</a>','<a class="jump-discovery">Bạn có biết?</a>')
for style_id,filename in [('discovery-styles','discovery.css'),('fact-toast-styles','fact-toast.css'),('warm-theme-styles','warm-theme.css'),('atlas-styles','atlas.css'),('beginner-styles','beginner.css'),('editorial-ui-styles','editorial-ui.css'),('review-learning-styles','review-learning.css'),('atlas-completion-styles','atlas-completion.css')]:
 style='<style id="'+style_id+'">\n'+(repo/filename).read_text()+'</style>'
 if 'id="'+style_id+'"' in html:
  html,n=re.subn(r'<style id="'+style_id+r'">[\s\S]*?</style>',lambda _:style,html);assert n==1
 else:once('</head>',style+'\n</head>')
code='  /* VNTT_ENHANCEMENTS_START */\n'+'\n'.join((repo/name).read_text()for name in ['discovery-app.js','navigation-app.js','fact-toast.js','warm-theme.js','vietnam-administration.js','atlas-app.js','teacher-app.js','beginner-app.js','media-app.js','editorial-ui.js','experience-preferences.js','site-enhancements.js'])+'\n  /* VNTT_ENHANCEMENTS_END */\n'
if '/* VNTT_ENHANCEMENTS_START */' in html:
 html,n=re.subn(r'  /\* VNTT_ENHANCEMENTS_START \*/[\s\S]*?  /\* VNTT_ENHANCEMENTS_END \*/\n',lambda _:code,html);assert n==1
else:once('  })();',code+'  })();')
# Layout hooks stay in the standalone build alongside the enhancement modules.
old='    alignSelectedMilestone(timelineStates[currentPage]);'
new='    mountWarmReadingLayout(currentPage);\n'+old
if new not in html:
 assert html.count(old)==1
 html=html.replace(old,new)
old="    sidebar.setAttribute('aria-hidden',String(!open));"
new=old+'\n    syncWarmSidebar(open);'
if new not in html:
 assert html.count(old)==1
 html=html.replace(old,new)
page.write_text(html)
print('Embedded navigation, feedback enhancements and',len(data['facts']),'historical facts.')
