"""Embed verified study map points and contextual archival media into the static app."""
import json,re,subprocess,sys
from pathlib import Path
repo=Path(__file__).resolve().parents[1];page=repo/'dist/index.html';h=page.read_text()
def tag_data(id,filename):
 global h
 payload=json.dumps(json.loads((repo/filename).read_text()),ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
 tag='<script type="application/json" id="'+id+'">'+payload+'</script>'
 if 'id="'+id+'"' in h:
  h,n=re.subn(r'<script type="application/json" id="'+id+r'">[\s\S]*?</script>',lambda _:tag,h);assert n==1
 else:h=h.replace('  <template id="timeline-template">','  '+tag+'\n  <template id="timeline-template">')
tag_data('atlas-study-data','atlas-study.json');tag_data('historical-media-data','historical-media.json')
if 'class="history-media"'not in h:
 h=h.replace('    <section class="history-discovery"','    <section class="history-media" aria-label="Hình ảnh và phim tư liệu"></section>\n    <section class="history-discovery"',1)
 h=h.replace("    root.querySelector('.history-discovery').id = `period-discoveries-${index}`;", "    root.querySelector('.history-discovery').id = `period-discoveries-${index}`;\n    root.querySelector('.history-media').id = `period-media-${index}`;\n    const mediaJump=document.createElement('a');mediaJump.href=`#period-media-${index}`;mediaJump.textContent='Ảnh và phim tư liệu';mediaJump.className='jump-media';root.querySelector('.chapter-jumps').append(mediaJump);")
 h=h.replace("    discoveries?.setContext(root.querySelector('.history-discovery'),{stage:index,from:subperiod.start,to:subperiod.end??currentYear});", "    media?.render(root.querySelector('.history-media'),{stage:index,period:periods[index].subperiods.indexOf(subperiod)});\n    discoveries?.setContext(root.querySelector('.history-discovery'),{stage:index,from:subperiod.start,to:subperiod.end??currentYear});")
h=h.replace("mediaJump.textContent='Ảnh và phim tư liệu';root.querySelector","mediaJump.textContent='Ảnh và phim tư liệu';mediaJump.className='jump-media';root.querySelector")
h=h.replace('let navigation=null,discoveries=null,atlas=null,learning=null;','let navigation=null,discoveries=null,atlas=null,learning=null,media=null;')
# Standalone source payloads remain reproducible instead of modifying embedded copies by hand.
for id,filename in [('subperiod-reading-data','subperiod-reading.json')]:
 if 'id="'+id+'"' in h:tag_data(id,filename)
# A reference map can still be useful when a historical boundary is unavailable.
h=h.replace("mode==='administration'?'Ranh giới hành chính đang được bổ sung':territoryReviewForYear(year)?'Bản đồ cho mốc này đang được đối chiếu':'Bản đồ cho mốc này đang được bổ sung'", "mode==='administration'?'Chưa đủ dữ liệu ranh giới hành chính':territoryReviewForYear(year)?'Đường ranh đang được đối chiếu':'Chưa đủ dữ liệu đường ranh lịch sử'")
h=h.replace("review?'Đang đối chiếu lại tư liệu bản đồ':'Bản đồ đang được bổ sung'", "review?'Đang đối chiếu lại đường ranh':'Chưa có lớp ranh giới lịch sử phù hợp'")
h=h.replace('Bạn vẫn có thể tìm hiểu các sự kiện, nhân vật và bối cảnh lịch sử ở phần nội dung phía trên.','Bản đồ vẫn có nền địa lý tham chiếu và các địa điểm có nguồn. Phần đường ranh chỉ được hiển thị khi có tư liệu phù hợp với mốc đang xem.')
page.write_text(h)
p=repo/'scripts/embed-enhancements.py';s=p.read_text()
s=s.replace("('review-learning-styles','review-learning.css')]","('review-learning-styles','review-learning.css'),('atlas-completion-styles','atlas-completion.css')]")
s=s.replace("'beginner-app.js','editorial-ui.js'","'beginner-app.js','media-app.js','editorial-ui.js'")
p.write_text(s)
p=repo/'site-enhancements.js';s=p.read_text()
if 'media=initializeHistoricalMedia();'not in s:
 s=s.replace('  discoveries=initializeHistoricalDiscoveries',"  media=initializeHistoricalMedia();\n  for(let index=0;index<periods.length;index++){const sp=timelineStates[index].mapSubperiod;media.render(timelineStates[index].root.querySelector('.history-media'),{stage:index,period:periods[index].subperiods.indexOf(sp)});}\n  discoveries=initializeHistoricalDiscoveries")
p.write_text(s)
subprocess.run([sys.executable,str(repo/'scripts/embed-enhancements.py')],check=True)
print('Embedded study-map evidence and contextual image/video catalog.')
