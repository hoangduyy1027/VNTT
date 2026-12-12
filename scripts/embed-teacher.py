"""Validate and embed the source-backed teacher guidance for every existing lesson."""
import json,re
from pathlib import Path
r=Path(__file__).resolve().parents[1];folder=r/'research/2026-12-09/teacher-final';lessons=[];registries={}
for name in ['historical-content-review.json','subperiod-reading.json','beginner-content.json','modern-study.json','review-bank.json','historical-facts.json']:
 registries.update(json.loads((r/name).read_text()).get('sources',{}))
for name in ['early','dynasty','modern']:lessons.extend(json.loads((folder/(name+'.json')).read_text())['lessons'])
expected={(e['stage'],e['subperiod'])for e in json.loads((r/'subperiod-reading.json').read_text())['entries']}
assert len(lessons)==41 and {(e['stage'],e['subperiod'])for e in lessons}==expected
for l in lessons:
 assert l['leadQuestion'] and len(l['connections'])==3 and all(l['connections'])
 assert l['distinction']['title']and l['distinction']['text']
 assert l['selfExplain']['prompt'] and 2<=len(l['selfExplain']['expectedPoints'])<=3
 assert l['sourceIds'] and all(s in registries for s in l['sourceIds']),(l['stage'],l['subperiod'],l['sourceIds'])
lessons.sort(key=lambda l:(l['stage'],l['subperiod']))
sources={s:registries[s]for l in lessons for s in l['sourceIds']}
d={'schemaVersion':1,'reviewedOn':'2026-12-09','purpose':'Câu hỏi dẫn đường và tự giải thích theo từng bài; hướng dẫn lập luận, không tự chấm điểm hay chứng nhận làm chủ kiến thức.','lessons':lessons,'sources':sources}
(r/'teacher-guidance.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
p=r/'dist/index.html';h=p.read_text();payload=json.dumps(d,ensure_ascii=False,separators=(',',':')).replace('</','<\\/');tag='<script type="application/json" id="teacher-guidance-data">'+payload+'</script>'
if 'id="teacher-guidance-data"'in h:h,n=re.subn(r'<script type="application/json" id="teacher-guidance-data">[\s\S]*?</script>',lambda _:tag,h);assert n==1
else:needle='  <template id="timeline-template">';assert h.count(needle)==1;h=h.replace(needle,'  '+tag+'\n'+needle)
style='<style id="teacher-styles">\n'+(r/'teacher.css').read_text()+'</style>'
if 'id="teacher-styles"'in h:h,n=re.subn(r'<style id="teacher-styles">[\s\S]*?</style>',lambda _:style,h);assert n==1
else:h=h.replace('</head>',style+'\n</head>')
p.write_text(h);print('Embedded teacher guidance:',len(lessons),'lessons;',len(sources),'source entries.')
