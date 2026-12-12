"""Merge the reviewed 1914–1945 expansion without changing existing question IDs."""
import json
from pathlib import Path
from collections import Counter
r=Path(__file__).resolve().parents[1]
d=json.loads((r/'review-bank.json').read_text())
new=[]
for name in ['ww1-questions.json','ww2-questions.json']:
 f=r/'research/2026-12-09/worldwars'/name
 if not f.exists():raise SystemExit(f'Missing reviewed expansion: {name}')
 part=json.loads(f.read_text());sources=part['sources']
 for sid,source in sources.items():
  if sid in d['sources']:assert d['sources'][sid]==source,(sid,'source collision')
  assert source.get('url','').startswith('https://') and source.get('title')
  d['sources'][sid]=source
 for q in part['questions']:
  assert q['type']=='choice' and q['stage']==3 and q['subperiod'] in [1,2,3],q['id']
  assert q['studyTheme'] in ['ww1','interwar','ww2'] and q['learningStep'] in ['context','developments','analysis','comparison','synthesis']
  assert len(q['options'])==len(set(q['options']))==len(q['optionExplanations'])==4
  assert type(q['answer']) is int and 0<=q['answer']<4
  assert q['concept'] and q['hint'] and q['pitfall'] and q['explanation'] and q['sourceIds']
  assert all(sid in sources for sid in q['sourceIds']),q['id']
  new.append(q)
assert len({q['id'] for q in new})==len(new)
assert len({q['concept'] for q in new})==len(new),'Repeated learning objective'
# Only this expansion's owned records are rebuilt; legacy questions remain byte-for-byte equivalent.
owned={q['id'] for q in new}
assert all(qid.startswith(('rev-ww1-deep-','rev-ww2-deep-')) for qid in owned)
d['questions']=[q for q in d['questions'] if q['id'] not in owned]+new
d['reviewedOn']='2026-12-09'
(r/'review-bank.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
print('World-war expansion:',len(new),'new questions;',dict(Counter(q['studyTheme'] for q in new)))
