"""Build the reviewed map-point and media catalogs from retained research records."""
import json,shutil,re,hashlib,sys
from pathlib import Path
repo=Path(__file__).resolve().parents[1];raw=Path(sys.argv[1])if len(sys.argv)>1 else repo/'research/2026-12-08/atlas-completion';research=repo/'research/2026-12-08/atlas-completion';research.mkdir(parents=True,exist_ok=True)
def read(n):return json.loads((raw/n).read_text())
def prose(t):
 return re.sub(r'(thế kỷ)([IVX]+)',r'\1 \2',re.sub(r'(năm|tháng|thế kỷ)(?=\d)',r'\1 ',t))
study={'schemaVersion':1,'reviewedOn':'2026-12-08','sources':{},'points':[],'method':'Địa điểm có nguồn, dùng tọa độ tham chiếu hoặc vị trí đại diện đã ghi độ chính xác. Không suy từ điểm thành ranh giới hoặc vùng kiểm soát. Các lớp đường ranh có nguồn được giữ độc lập.'}
precision={'approximate-locality':'định vị khái quát theo địa danh hiện nay','published-reference-coordinate':'tọa độ tham chiếu do nguồn công bố','source-published-coordinate':'tọa độ tham chiếu do nguồn công bố','official-coordinate':'tọa độ tham chiếu do nguồn công bố','published-reference-point':'tọa độ tham chiếu do nguồn công bố'}
for n in ['early-map-research.json','modern-map-research.json']:
 d=read(n);study['sources'].update(d['sources'])
 for point in d['points']:
  p=dict(point);p['originalKind']=p['kind'];p['kind']={'power-center':'capital','settlement':'heritage','port':'heritage','resistance':'heritage','government':'event','education':'heritage','demarcation':'heritage','economy':'heritage'}.get(p['kind'],p['kind']);p['subperiods']=[p.pop('subperiod')];p['locationPrecision']=precision.get(p['locationPrecision'],p['locationPrecision']);p['note']=prose(' '.join(v for v in [p['note'],p.get('coordinateNote')]if v));study['points'].append(p)
 
 if (raw/n).resolve()!=(research/n).resolve():shutil.copyfile(raw/n,research/n)
assert len(study['points'])==60
assert len({p['id']for p in study['points']})==60
assert len({(p['stage'],i)for p in study['points']for i in p['subperiods']})==41
for p in study['points']:
 assert 0<=p['stage']<6 and 98<p['lon']<120 and 5<p['lat']<27 and p['from']<=p['to']
 assert p['kind']in['capital','archaeology','battle','heritage','event'],p
 assert all(s in study['sources']for s in p['sourceIds'])
(repo/'atlas-study.json').write_text(json.dumps(study,ensure_ascii=False,indent=2)+'\n')
verifiedVideos={}
for n in ['youtube-early-metadata.json','youtube-modern-metadata.json']:
 if(raw/n).exists():
  entries=read(n)
  if isinstance(entries,dict):entries=[{'videoId':k,'title':v.get('title'),'channel':v.get('author_name'),'channelUrl':v.get('author_url'),'thumbnailUrl':v.get('thumbnail_url'),'verified':bool(v.get('title')and v.get('author_name'))}for k,v in entries.items()if isinstance(v,dict)]
  for entry in entries:
   if isinstance(entry,dict)and entry.get('videoId'):verifiedVideos[entry['videoId']]=entry
media={'schemaVersion':1,'reviewedOn':'2026-12-08','sources':{},'items':[],'limitations':['Tư liệu được chọn theo mức liên quan; không có nghĩa mỗi thời kỳ đều còn ảnh đương thời hoặc có phim riêng.','YouTube có thể giới hạn phát hoặc nhúng theo thiết bị, khu vực và lựa chọn của kênh; luôn có liên kết mở trên YouTube.']}
manifest={x['itemId']:x for x in read('modern-assets-manifest.json')}if(raw/'modern-assets-manifest.json').exists()else{}
assets=repo/'dist/assets/history';assets.mkdir(parents=True,exist_ok=True)
for n in ['media-early.json','media-modern.json']:
 d=read(n);media['sources'].update(d['sources'])
 for item in d['items']:
  i=dict(item)
  if i['type']=='video' and ('VTV TALK'in i.get('publisher','') or 'VTV TALK'in i.get('creator','')):continue
  if i['type']=='image':
   candidates=[i.get('localPath'),manifest.get(i['id'],{}).get('localPath'),*[str(p)for p in assets.glob(i['id']+'.*')]];local=next((str(p)for p in candidates if p and Path(p).exists()),None)
   if local and Path(local).exists():
    p=Path(local);target=assets/(i['id']+p.suffix);shutil.copyfile(p,target)if p.resolve()!=target.resolve()else None;i['remoteImageUrl']=i['imageUrl'];i['imageUrl']='assets/history/'+target.name;i['sha256']=hashlib.sha256(target.read_bytes()).hexdigest()
   i['mediaKind']='archival-map'if i.get('materialKind')=='historical-map'or 'map'in i['id'] else 'documentary'if i.get('materialKind')=='historical-photograph'else'heritage-photograph'
  else:
   vid=i.get('videoId')or re.search(r'(?:v=|youtu.be/)([A-Za-z0-9_-]{11})',i['url']).group(1);assert re.fullmatch('[A-Za-z0-9_-]{11}',vid);i['videoId']=vid
   meta=verifiedVideos.get(vid,{})
   if meta.get('verified')and meta.get('thumbnailUrl'):i['thumbnailUrl']=meta['thumbnailUrl'];i['originalTitle']=meta.get('title');i['channelUrl']=meta.get('channelUrl');i.setdefault('verification',{})['oEmbed']='Tiêu đề, kênh và ảnh thu nhỏ được xác minh qua YouTube oEmbed ngày 08/12/2026; chưa bảo đảm khả năng nhúng tại mọi khu vực.'
  for key in ['localPath','evidenceFile','downloadVerified','contentType','byteLength']:i.pop(key,None)
  assert i['sourceUrl'].startswith('https://')and i['subperiods']and i.get('license')
  media['items'].append(i)
 
 if (raw/n).resolve()!=(research/n).resolve():shutil.copyfile(raw/n,research/n)
assert len({i['id']for i in media['items']})==len(media['items'])
(repo/'historical-media.json').write_text(json.dumps(media,ensure_ascii=False,indent=2)+'\n')
for n in ['content-audit.json','youtube-early-metadata.json','youtube-modern-metadata.json','early-assets-manifest.json','modern-assets-manifest.json']:
 if (raw/n).exists() and (raw/n).resolve()!=(research/n).resolve():shutil.copyfile(raw/n,research/n)
print('Study points',len(study['points']),'across41periods; media',len(media['items']),'images',sum(i['type']=='image'for i in media['items']),'videos',sum(i['type']=='video'for i in media['items']),'local assets',len(list(assets.glob('*'))))
