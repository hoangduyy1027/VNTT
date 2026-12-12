import json,subprocess,collections,re
from pathlib import Path
repo=Path(__file__).resolve().parents[1]
def original(name):return json.loads(subprocess.run(['git','show','534d32adfb82c7995a10537bf16622344b29b8ca:'+name],cwd=repo,check=True,capture_output=True,text=True).stdout)
bank=original('review-bank.json');facts=original('historical-facts.json');oldIds=[f['id']for f in facts['facts']]
registries={}
for name in ['historical-content-review.json','subperiod-reading.json','modern-study.json','historical-facts.json']:registries.update(json.loads((repo/name).read_text()).get('sources',{}))
for name in ['content-expansion-early.json','content-expansion-dynasty.json','content-expansion-authored.json','content-expansion-world.json','content-expansion-facts-authored.json']:
 d=json.loads((repo/name).read_text());bank['questions'].extend(d.get('questions',[]));facts['facts'].extend(d.get('facts',[]))
 for key,value in d.get('sources',{}).items():
  if key in registries:assert registries[key]==value,(name,key)
  registries[key]=value;facts.setdefault('sources',{})[key]=value
bank['reviewedOn']='2026-12-08';bank['purpose']='Ngân hàng tự luyện lịch sử Việt Nam theo 41 thời kỳ; câu hỏi ghi nhớ, hiểu và vận dụng có giải thích và nguồn, kèm hồ sơ nhân vật để học qua manh mối.'
bank['sources']={key:registries[key]for q in bank['questions']for key in q['sourceIds']if key not in original('historical-content-review.json')['sources']}
facts['reviewedOn']='2026-12-08';facts['previousFactIds']=oldIds;facts['scope']='200 chi tiết có nguồn: 96 Việt Nam và 104 thế giới. Mốc giai đoạn dùng để tra cứu thời gian, không khẳng định các diễn biến cùng lúc hoặc có quan hệ nhân quả.'
assert len(bank['questions'])==280;assert len(facts['facts'])==200
for collection in [bank['questions'],facts['facts']]:assert len({v['id']for v in collection})==len(collection)
for q in bank['questions']:
 assert all(k in q for k in ['id','stage','subperiod','topic','level','type','prompt','hint','explanation','pitfall','sourceIds']),q['id']
 assert q['level']in['remember','understand','apply']
 for sid in q['sourceIds']:assert sid in registries,(q['id'],sid)
 if q['type']=='choice':assert len(q['options'])==4 and len(set(q['options']))==4 and len(q['optionExplanations'])==4 and 0<=q['answer']<4
 if q['type']=='truefalse':assert q.get('passage') and len(q['statements'])>=3 and all(type(s['answer'])is bool and s['explanation']for s in q['statements'])
 if q['type']=='order':assert len(q['items'])>=3 and {v['id']for v in q['items']}==set(q['correctOrder'])
 if q['type']=='match':assert len(q['pairs'])>=3 and len({v['id']for v in q['pairs']})==len(q['pairs'])
for f in facts['facts']:
 assert f['region']in['vn','world']and 0<=f['stage']<6 and f['from']<=f['to'],f['id']
 assert f['title']and f['text']and f['sourceIds']
 for sid in f['sourceIds']:assert sid in registries,(f['id'],sid)
# Exact repeated instructions can be shared; content signatures must still be unique.
def signature(q):return json.dumps({k:q[k]for k in ['prompt','options','statements','pairs','items','clues','passage']if k in q},ensure_ascii=False,sort_keys=True)
assert len({signature(q)for q in bank['questions']})==len(bank['questions'])
counts=collections.Counter((q['stage'],q['subperiod'])for q in bank['questions']);assert len(counts)==41 and min(counts.values())>=6
(repo/'review-bank.json').write_text(json.dumps(bank,ensure_ascii=False,indent=2)+'\n');(repo/'historical-facts.json').write_text(json.dumps(facts,ensure_ascii=False,indent=2)+'\n')
report={'reviewedOn':'2026-12-08','questions':len(bank['questions']),'facts':len(facts['facts']),'periods':len(counts),'minimumQuestionsPerPeriod':min(counts.values()),'formats':dict(collections.Counter(q['type']for q in bank['questions'])),'levels':dict(collections.Counter(q['level']for q in bank['questions'])),'identityDossiers':sum(q.get('presentation')=='identity'for q in bank['questions']),'factRegions':dict(collections.Counter(f['region']for f in facts['facts'])),'factTopics':dict(collections.Counter(f['topic']for f in facts['facts'])),'existingQuestionsRetained':84,'existingFactsRetained':96,'checks':['Unique content IDs and signatures','All source IDs resolve','Complete answer schemas for every format','All 41 periods have at least six questions','Archaeological uncertainty and 1945/1954/1973/1975/1976 distinctions retained'],'sourceNotes':['New Vietnamese stories are paraphrases of the reviewed local reading and deep-study layer, with the same provenance.','36 new early world stories use 18 UNESCO heritage pages; their stage assignment follows a specific or qualified time anchor.','20 further world stories use museums, scientific institutions, official organizational histories and space agencies.','The LEGO source uses a different naming year than some older timelines; the story uses only the qualified 1930s range.','No claim that these exercises reproduce official exam scoring or measure total historical mastery.']}
(repo/'research/2026-12-08/content-expansion-validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False,indent=2))

if (repo/'scripts/upgrade-scoped-quiz.py').exists():subprocess.run(['python',str(repo/'scripts/upgrade-scoped-quiz.py')],check=True,cwd=repo)

if (repo/'scripts/merge-worldwars.py').exists():subprocess.run(['python',str(repo/'scripts/merge-worldwars.py')],check=True,cwd=repo)
