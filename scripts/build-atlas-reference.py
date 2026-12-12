"""Build the regional atlas from downloaded source files; no guessed boundaries.
Usage: PYTHONPATH=<GIS dependencies> python scripts/build-atlas-reference.py RAW_DIR CLIO_FILE
Requires shapely, pyproj and pyshp. Data output is embedded by embed-atlas.py.
"""
import sys,json,math,hashlib,zipfile,re
from pathlib import Path
from collections import defaultdict
import shapefile
from shapely.geometry import shape,box,Point
from shapely.ops import transform,unary_union
from pyproj import Transformer
repo=Path(__file__).resolve().parents[1]
raw=Path(sys.argv[1]);cliofile=Path(sys.argv[2])
clip=box(99,5.5,119,26)
merc=lambda lat:math.degrees(math.log(math.tan(math.pi/4+math.radians(lat)/2)))
def xy(lon,lat):return [round(42*(lon-102),3),round(42*(merc(24)-merc(lat)),3)]
def project(x,y,z=None):return (42*(x-102),42*(merc(24)-merc(y)))
def path(g):
 if g.is_empty:return ''
 t=g.geom_type
 if t in ['MultiPolygon','GeometryCollection','MultiLineString']:return ''.join(path(a)for a in g.geoms)
 rings=[g.exterior,*g.interiors]if t=='Polygon'else[g]if t in ['LineString','LinearRing']else[]
 out=[]
 for ring in rings:
  coords=list(ring.coords)
  if len(coords)<2:continue
  out.append('M'+'L'.join(f'{xy(*p[:2])[0]:.2f},{xy(*p[:2])[1]:.2f}'for p in coords)+('Z'if t=='Polygon'else''))
 return ''.join(out)
def clipped(g,tolerance=.012):
 if not g.is_valid:g=g.buffer(0)
 return g.intersection(clip).simplify(tolerance,preserve_topology=True)
def point(g):
 a=max(g.geoms,key=lambda z:z.area)if g.geom_type=='MultiPolygon'else g
 p=a.representative_point();return xy(p.x,p.y)
def bounds(g):
 a,b,c,d=g.bounds;x1,y1=xy(a,d);x2,y2=xy(c,b);return [x1,y1,round(x2-x1,3),round(y2-y1,3)]
def readshp(name):
 folder=raw/name
 if not folder.exists():zipfile.ZipFile(raw/(name+'.zip')).extractall(folder)
 r=shapefile.Reader(str(next(folder.glob('*.shp'))))
 for f in r.iterShapeRecords():yield f.record.as_dict(),shape(f.shape.__geo_interface__)
source={
 'ne':{'title':'Natural Earth · nền tự nhiên 1:10 triệu','url':'https://www.naturalearthdata.com/downloads/10m-physical-vectors/','license':'Public domain','licenseUrl':'https://www.naturalearthdata.com/about/terms-of-use/','note':'Đường bờ và địa danh tham chiếu hiện nay; vùng núi và vị trí nhãn khái quát, không phục dựng đường bờ cổ.'},
 'clio':{'title':'Cliopatria / Seshat · phục dựng khu vực','url':'https://github.com/Seshat-Global-History-Databank/cliopatria','paperUrl':'https://pmc.ncbi.nlm.nih.gov/articles/PMC11822181/','license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','note':'Ước tính học thuật. Khoảng năm là hiệu lực của bản ghi hình học, không phải niên đại thành lập chính quyền hay xác nhận kiểm soát thực tế.'},
 'wb':{'title':'World Bank WDI / FAO · diện tích bề mặt quốc gia','url':'https://data.worldbank.org/indicator/AG.SRF.TOTL.K2','license':'CC BY 4.0','licenseUrl':'https://datacatalog.worldbank.org/public-licenses#cc-by','note':'Số liệu theo năm, bao gồm đất và thủy vực theo định nghĩa WDI; không phải diện tích vùng biển.'},
 'phuquoc':{'title':'Đặc khu Phú Quốc · vị trí địa lý','url':'https://phuquoc.angiang.gov.vn/gioi-thieu-ve-phu-quoc-0'},
 'condao':{'title':'Cổng thông tin du lịch Côn Đảo · vị trí quần đảo','url':'https://www.condao.com.vn/vi/news/Tin-tuc/thong-tin-tong-quan-huyen-con-dao-1676.html'},
 'catba':{'title':'UNESCO · Vịnh Hạ Long – Quần đảo Cát Bà','url':'https://whc.unesco.org/en/list/672/'},
 'bachlongvi':{'title':'Đặc khu Bạch Long Vỹ · vị trí địa lý','url':'https://bachlongvy.haiphong.gov.vn/dieu-kien-tu-nhien/vi-tri-dia-ly-va-khi-hau-huyen-dao-bach-long-vy-591919'},
 'islands':{'title':'Tư liệu biển đảo · vị trí Hoàng Sa, Trường Sa','url':'https://tlpl.moj.gov.vn/Pages/chi-tiet-de-tai.aspx?CategoryDT=DT&ItemID=736'},
 'guangdong':{'title':'Sở Ngoại vụ Quảng Đông · phân biệt tỉnh Quảng Đông và thành phố Quảng Châu','url':'https://en.gdfao.gov.cn/aboutguangdong.html'},
 'hoanglien':{'title':'Vườn quốc gia Hoàng Liên · vị trí trên dãy Hoàng Liên Sơn','url':'https://hoanglienpark.com/about-us'},
 'lyson':{'title':'Quy hoạch Lý Sơn · tư liệu địa lý và đất đai','url':'https://lyson.quangngai.gov.vn/upload/2006771/20250508/1BCTMTHKHSDD_2025-LY_SON_CONG_BO_da_gop_ca1f1.pdf'},
 'phuquy':{'title':'UBND Phú Quý · thuyết minh quy hoạch sử dụng đất','url':'https://storage-vnportal.vnpt.vn/btn-ubnd/sitefolders/phuquy/N%C4%83m%202024/Th%C3%A1ng%208/170-TB%20kem%20BCTM%20DCQHSDD2030%20PHU%20QUY%202972024.pdf'},
 'coto':{'title':'Cảng vụ Hàng hải Quảng Ninh · tư liệu tọa độ Cô Tô','url':'https://cangvuhanghaiquangninh.gov.vn/images/uploads/attach/TT50-2025-TT-BXD.pdf'}
}
features=[]
def feat(id,name,kind,lonlat,sourceId='ne',**kw):
 f={'id':id,'name':name,'kind':kind,'point':xy(*lonlat),'sourceId':sourceId,'positionKind':'cartographic-reference','note':'Vị trí nhãn khái quát; dùng địa danh hiện nay để tham chiếu, không khẳng định tên gọi hoặc chủ quyền trong năm lịch sử.',**kw};features.append(f);return f
land=unary_union([clipped(g,.008)for _,g in readshp('land')if g.intersects(clip)])
terrain=[]
regionNames={'CHAÎNE ANNAMITIQUE':'Dãy Trường Sơn','Central Highlands':'Tây Nguyên','Dângrêk Ra.':'Dãy Dângrêk','Nan Ling Mts.':'Dãy Nam Lĩnh','Khorat Plat.':'Cao nguyên Khorat','Mekong Delta':'Đồng bằng sông Cửu Long','HAINAN':'Đảo Hải Nam','Paracel Islands':'Quần đảo Hoàng Sa','Spratly Islands':'Quần đảo Trường Sa','Palawan':'Đảo Palawan'}
for d,g in readshp('regions'):
 name=d.get('NAME');
 if name not in regionNames:continue
 c=clipped(g);p=c.representative_point();kind='island'if d['FEATURECLA']=='Island'else'archipelago'if d['FEATURECLA']=='Island group'else'terrain'
 # Labels for broad regions indicate a location within the source polygon, not a surveyed center.
 overrides={'Paracel Islands':(112,16.5),'Spratly Islands':(114.4,9.6),'CHAÎNE ANNAMITIQUE':(105.8,18.5),'Central Highlands':(108.05,13.5),'HAINAN':(109.75,19.1),'Mekong Delta':(105.55,10.0)}
 f=feat('ne-region-'+str(d.get('NE_ID')),regionNames[name],kind,overrides.get(name,(p.x,p.y)),rank=0 if kind=='archipelago'else 2)
 if kind=='terrain':terrain.append({'id':f['id'],'path':path(c),'sourceId':'ne'})
 if kind=='archipelago':f['note']='Ký hiệu vị trí quần đảo và tên gọi hiện nay; không biểu diễn diện tích quần đảo, ranh giới biển, chủ quyền hoặc quyền kiểm soát của năm đang xem.'
for d,g in readshp('peaks'):
 if not g.intersects(clip):continue
 n=d.get('name_en')or d['name'];vn=d.get('name_vi')or n
 if n in ['Coloane Alto','Hongtu Zhang','Daiyun Shan','Mount Shikengkong']:continue
 feat('ne-peak-'+str(d['ne_id']),'Fansipan'if n=='Fansipan'else vn,'peak',(g.x,g.y),rank=3)
feat('hoang-lien-son','Dãy Hoàng Liên Sơn','terrain',(103.8,22.15),'hoanglien',rank=1)
for id,n,p,s,r in [
 ('phu-quoc','Đảo Phú Quốc',(103.99,10.23),'phuquoc',1),('con-dao','Quần đảo Côn Đảo',(106.63,8.69),'condao',1),
 ('cat-ba','Đảo Cát Bà',(107.0,20.8),'catba',2),('bach-long-vi','Đảo Bạch Long Vĩ',(107.72,20.13),'bachlongvi',2),
 ('ly-son','Đảo Lý Sơn',(109.12,15.38),'lyson',2),('phu-quy','Đảo Phú Quý',(108.94,10.52),'phuquy',2),('co-to','Đảo Cô Tô',(107.76,20.98),'coto',3)]:feat(id,n,'island',p,s,rank=r)
for id,n,p in [('bien-dong','BIỂN ĐÔNG',(114.2,14.1)),('vinh-bac-bo','Vịnh Bắc Bộ',(107.85,19.35)),('vinh-thai-lan','Vịnh Thái Lan',(102.1,9.25)),('quynh-chau','Eo biển Quỳnh Châu',(110.15,20.12))]:feat(id,n,'sea',p,rank=0 if id=='bien-dong'else 1)
rivers=[];lakes=[]
for d,g in readshp('rivers'):
 if not g.intersects(clip)or not d.get('name')or d.get('scalerank',10)>7:continue
 c=clipped(g,.009);n=d.get('name_vi')or d.get('name_en')or d['name'];n={'Hồng':'Sông Hồng','Mê Kông':'Sông Mê Kông','Chao Phraya':'Sông Chao Phraya'}.get(n,n if n.startswith('Sông')else'Sông '+n)
 rivers.append({'id':'river-'+str(d.get('ne_id',len(rivers))),'name':n,'path':path(c),'sourceId':'ne'})
for n,p in [('Sông Hồng',(104.9,21.55)),('Sông Mê Kông',(105.5,16.1)),('Sông Chao Phraya',(100.5,15.1))]:feat('label-'+n,n,'river',p,rank=3)
for d,g in readshp('lakes'):
 if not g.intersects(clip)or d['featurecla']!='Lake':continue
 c=clipped(g);lakes.append({'id':'lake-'+str(len(lakes)),'name':d.get('name_vi')or d.get('name'),'path':path(c),'sourceId':'ne'})
 p=c.representative_point();feat('lake-'+str(len(lakes)),('Biển Hồ (Tonlé Sap)'if d.get('name')=='Tonlé Sap'else d.get('name_vi')or d['name']),'lake',(p.x,p.y),rank=2)
# Modern administrative geometry is confined to its represented year; no nearest-year filling.
modern=[];eq=Transformer.from_crs('EPSG:4326','EPSG:6933',always_xy=True).transform
countries={'CHN':('Trung Quốc',2019),'LAO':('Lào',2017),'KHM':('Campuchia',2017),'THA':('Thái Lan',2017)}
translations={'Hainan Province':'Hải Nam','Guangxi Zhuang Autonomous Region':'Quảng Tây','Yunnan Province':'Vân Nam','Guizhou Province':'Quý Châu','Guangzhou Province':'Quảng Đông','Guangdong Province':'Quảng Đông','Fujian Province':'Phúc Kiến','Hunan Province':'Hồ Nam','Jiangxi Province':'Giang Tây','Hong Kong Special Administrative Region':'Hồng Kông','Macau Special Administrative Region':'Ma Cao'}
for iso,(name,year)in countries.items():
 sid='gb-'+iso;src='geoBoundaries / Wikimedia Commons'if iso=='CHN'else'geoBoundaries / OpenStreetMap / Wambacher'
 source[sid]={'title':f'{src} · {name}, mốc {year}','url':f'https://www.geoboundaries.org/api/current/gbOpen/{iso}/ADM1/','downloadUrl':f'https://github.com/wmgeolab/geoBoundaries/tree/main/releaseData/gbOpen/{iso}/ADM1','license':'Public domain'if iso=='CHN'else'ODbL 1.0','licenseUrl':'https://www.geoboundaries.org/'if iso=='CHN'else'https://opendatacommons.org/licenses/odbl/1-0/','note':'Địa giới khái quát theo năm đại diện của nguồn; không phải xác nhận pháp lý. Chỉ hiển thị phần nằm trong khung khu vực.'}
 units=[]
 for f in json.loads((raw/f'{iso}-ADM1.geojson').read_text())['features']:
  g=shape(f['geometry'])
  if not g.is_valid:g=g.buffer(0)
  if not g.intersects(clip):continue
  c=clipped(g,.012)
  if c.is_empty or c.area<.01:continue
  orig=f['properties']['shapeName'];label=translations.get(orig,orig.replace(' Province',''))
  units.append({'id':f['properties']['shapeID'],'name':label,'sourceName':orig,'path':path(c),'point':point(c),'bounds':bounds(c),'areaGeometryKm2':round(transform(eq,g).area/1e6,1),'sourceId':sid,**({'nameNote':'Nguồn ghi nhầm tên cấp tỉnh là Guangzhou Province. Nhãn đã được chuẩn hóa thành Quảng Đông (Guangdong); Quảng Châu là thủ phủ.','relatedSourceId':'guangdong'}if orig=='Guangzhou Province'else{})})
 g=shape(json.loads((raw/f'{iso}-ADM0.geojson').read_text())['features'][0]['geometry']);c=clipped(g)
 modern.append({'iso':iso,'name':name,'year':year,'units':units,'path':path(c),'point':point(c),'sourceId':sid,'kind':'dated-research-reference'})
for iso,(name,p)in {'CHN':('TRUNG QUỐC',(108.7,24.2)),'LAO':('LÀO',(103.5,19.2)),'KHM':('CAMPUCHIA',(104.7,12.8)),'THA':('THÁI LAN',(100.6,16.1))}.items():
 feat('reference-country-'+iso,name,'country-reference',p,'gb-'+iso,rank=2,iso=iso,minYear=1976,note='Tên khu vực hiện nay để tham chiếu. Không tự mở rộng ranh giới của bộ dữ liệu nguồn sang năm đang xem.')

# A bounded selection of surrounding polities, with explicit scholarly uncertainty.
translationsHist={'Minyue':'Mân Việt','Qin Dynasty':'Nhà Tần','Han Dynasty':'Nhà Hán','Xin Dynasty':'Nhà Tân','Eastern Wu':'Đông Ngô','Shu Han':'Thục Hán','Cao Wei':'Tào Ngụy','Western Jin':'Tây Tấn / Đông Tấn theo nguồn','Liu Song Dynasty':'Lưu Tống','Southern Qi':'Nam Tề','Liang Dynasty':'Nhà Lương','Chen Dynasty':'Nhà Trần (Trung Quốc)','Sui Dynasty':'Nhà Tùy','Tang Dynasty':'Nhà Đường','Southern Han':'Nam Hán','Northern Song':'Bắc Tống','Southern Song':'Nam Tống','Yuan Dynasty':'Nhà Nguyên','Ming Dynasty':'Nhà Minh','Qing Dynasty':'Nhà Thanh','Kingdom of Dali':'Đại Lý','Nanzhao':'Nam Chiếu','Khmer Empire':'Đế quốc Khmer','Chenla':'Chân Lạp','Funan':'Phù Nam','Chámpa':'Champa','Sukhothai Kingdom':'Sukhothai','Ayutthaya Kingdom':'Ayutthaya','Lan Xang':'Lan Xang','Lan Na Kingdom':'Lan Na','Cambodia':'Campuchia','Rattanakosin Kingdom':'Xiêm (Rattanakosin)','Thonburi Kingdom':'Thonburi','Kingdom of Luang Phrabang':'Luang Prabang','Kingdom of Vientiane':'Viêng Chăn','Kingdom of Champasak':'Champasak','Kingdom of Thailand':'Thái Lan','Republic of China':'Trung Hoa Dân quốc','People\'s Republic of China':'Trung Quốc','Kingdom of Laos':'Vương quốc Lào','Kingdom of Cambodia':'Vương quốc Campuchia','Communist Laos':'CHDCND Lào','People\'s Republic of Kampuchea':'CHND Campuchia','Khmer Rouge':'Campuchia Dân chủ'}
history=[]
for index,f in enumerate(json.loads(cliofile.read_text())['features']):
 a=f['properties'];n=a['Name']
 if a['Type']!='POLITY'or n not in translationsHist:continue
 # Some source rows have known name/date defects. Keep them out instead of redrawing them.
 if n in ['Western Jin','Yuan Dynasty','Qing Dynasty','Cambodia','Khmer Empire','Chenla','Funan','Chámpa','Han Dynasty','Tang Dynasty','Liang Dynasty','Sui Dynasty','Southern Han','Ming Dynasty']:continue
 if n=='Republic of China'and a['FromYear']>=1949:continue
 g=shape(f['geometry'])
 if not g.is_valid:g=g.buffer(0)
 if not g.intersects(clip):continue
 c=clipped(g,.025)
 if c.is_empty or c.area<.08:continue
 start,end=a['FromYear'],a['ToYear']
 if n=='Republic of China':end=min(end,1948)
 if n=="People's Republic of Kampuchea":end=min(end,1989)
 if n=='Kingdom of Cambodia'and start>=1976 and start<1993:start=1993
 if start>end:continue
 history.append({'id':f'clio-context-{index}','name':translationsHist[n],'entity':n,'from':start,'to':end,'sourceFrom':a['FromYear'],'sourceTo':a['ToYear'],'areaKm2':a['Area'],'path':path(c),'point':point(c),'sourceId':'clio','kind':'scholarly-estimate'})
# Exact-year WDI values. None are filled forward.
wb=json.loads((raw/'neighbor-areas.json').read_text());stats=[{'iso':r['countryiso3code'],'year':int(r['date']),'valueKm2':r['value'],'sourceId':'wb'}for r in wb[1]if r['value']is not None and int(r['date'])>=1976]
# Label anchors are derived from the already reviewed VN polygons in the build.
html=(repo/'dist/index.html').read_text();existing=json.loads(re.search(r'<script[^>]+id="territory-data"[^>]*>(.*?)</script>',html,re.S)[1]);targetLabels={}
for layer in existing['layers']+existing['reconstructions']:
 rings=[]
 for part in layer['path'].split('M')[1:]:
  coords=[tuple(map(float,p.split(',')))for p in part.rstrip('Z').split('L')if ','in p]
  if len(coords)>3:
   from shapely.geometry import Polygon
   g=Polygon(coords)
   if not g.is_valid:g=g.buffer(0)
   if not g.is_empty:rings.append(g)
 if rings:
  g=max(rings,key=lambda g:g.area);p=g.representative_point();targetLabels[layer['id']]=[round(p.x,3),round(p.y,3)]
output={'targetLabels':targetLabels,'schemaVersion':1,'reviewedOn':'2026-12-05','projection':{'type':'Mercator','formula':'x=42*(lon-102); y=42*(mercatorDegrees(24)-mercatorDegrees(lat))','unit':'SVG units'},'regionalView':[-84,-38,777,850],'islandsView':[168,245,525,540],'sources':source,'land':{'path':path(land),'sourceId':'ne'},'terrain':terrain,'rivers':rivers,'lakes':lakes,'features':features,'neighborSnapshots':modern,'neighborReconstructions':history,'areaStatistics':stats,'policy':{'physicalReferenceOnly':True,'noHistoricalCoastline':True,'noModernBoundaryExtrapolation':True,'noMaritimeClaimsDrawn':True,'neighborEstimatesOnlyWhenVietnamHasDatedGeometry':True,'skipVietnamReviewExclusions':True,'croppedNeighborAreaIsNeverNationalArea':True}}
(repo/'atlas-reference.json').write_text(json.dumps(output,ensure_ascii=False,separators=(',',':')))
manifest={'reviewedOn':output['reviewedOn'],'sources':source,'downloads':json.loads((raw/'download-urls.json').read_text()),'sourceHashes':{p.name:hashlib.sha256(p.read_bytes()).hexdigest()for p in [*raw.glob('*.zip'),*raw.glob('*.geojson'),raw/'neighbor-areas.json',cliofile]},'counts':{'referenceFeatures':len(features),'neighborSnapshotUnits':{r['iso']:len(r['units'])for r in modern},'neighborReconstructions':len(history)},'rejected':['VNM geoBoundaries ADM1: source based on Wikimedia, 64 units and annual ambiguity in 2008; retained GSO/OCHA and archival sources instead.','Several Cliopatria dynasty labels and regional extents show chronology or control conflicts; omitted those polity families rather than extending them into VN review exclusions.'],'method':['Clip only to a geographic viewport, never to modern Vietnam borders.','Keep source area for full polity separate from displayed clipped geometry.','Compute administrative geometry area on original full geometry using EPSG:6933; show as estimate, not official statistics.','No reservoir geometry on ancient reference maps.','Island and region label locations are approximate cartographic anchors, not boundary or sovereignty polygons.']}
folder=repo/'research/2026-12-05';folder.mkdir(parents=True,exist_ok=True);(folder/'atlas-source-review.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
print(json.dumps(manifest['counts'],ensure_ascii=False));print('Atlas bytes:',(repo/'atlas-reference.json').stat().st_size)
