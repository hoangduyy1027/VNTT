import json,itertools
from pathlib import Path
r=Path(__file__).resolve().parents[1];d=json.loads((r/'review-bank.json').read_text());d['questions']=[q for q in d['questions']if not q['id'].startswith('rev-mcq-depth-')];new=[]
for q in list(d['questions']):
 if q['type']=='choice':continue
 n={k:q[k]for k in ['stage','subperiod','topic','level','sourceIds','hint','pitfall']};n.update(id='rev-mcq-depth-'+q['id'],type='choice',derivedFrom=q['id']);n['level']='understand'if q['type']!='order'else q['level']
 if q['type']=='truefalse':
  truth=tuple(s['answer']for s in q['statements']);combos=list(itertools.product([False,True],repeat=len(truth)));wrong=sorted([c for c in combos if c!=truth],key=lambda c:sum(a!=b for a,b in zip(c,truth)))[:3];opts=[truth]+wrong
  def label(c):
   ix=[str(i+1)for i,v in enumerate(c)if v];return 'Không nhận định nào đúng.'if not ix else 'Tất cả nhận định đều đúng.'if len(ix)==len(c)else 'Chỉ nhận định '+', '.join(ix)+' đúng.'
  n.update(prompt='Đối chiếu đoạn đọc: phương án nào xác định đúng các nhận định?',passage=q['passage'],stimulus=[s['text']for s in q['statements']],options=[label(c)for c in opts],optionExplanations=[' '.join(('Nhận định '+str(i+1)+': '+s['explanation'])for i,s in enumerate(q['statements'])if c[i]!=truth[i])or 'Đối chiếu đúng toàn bộ nhận định với đoạn đọc.'for c in opts],explanation=' '.join(str(i+1)+'. '+s['explanation']for i,s in enumerate(q['statements'])))
 elif q['type']=='order':
  ids=q['correctOrder'];texts={i['id']:i['text']for i in q['items']};orders=[ids]+[list(p)for p in itertools.permutations(ids)if list(p)!=ids][:3];correct=' → '.join(texts[i]for i in ids)
  n.update(prompt='Trình tự nào phản ánh đúng diễn biến từ trước đến sau?',options=[' → '.join(texts[i]for i in order)for order in orders],explanation=q['explanation'],optionExplanations=[q['explanation']]+['Trình tự này đảo vị trí của các mốc. Thứ tự đúng: '+correct+'.'for _ in range(3)])
 else:
  pairs=q['pairs'];a=pairs[0];opts=[a['left']+' — '+a['right']]+[p['left']+' — '+pairs[(i+1)%len(pairs)]['right']for i,p in enumerate(pairs[:3])]
  n.update(prompt='Cặp thông tin nào ghép đúng bối cảnh, chủ thể hoặc vai trò?',options=opts,explanation=a['left']+' gắn với '+a['right']+'. '+q['explanation'],optionExplanations=[q['explanation']]+['Cặp này hoán đổi vai trò. Đúng phải là: '+p['left']+' — '+p['right']+'.'for p in pairs[:3]])
 assert len(set(n['options']))==4,q['id'];offset=len(new)%4
 for k in ['options','optionExplanations']:n[k]=n[k][offset:]+n[k][:offset]
 n['answer']=(-offset)%4;new.append(n)
d['questions']+=new;d['reviewedOn']='2026-12-09';(r/'review-bank.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print('MCQ',sum(q['type']=='choice'for q in d['questions']),'total',len(d['questions']))
