"""Reproducible shell/settings fixes, applied after the existing module builders."""
import re
from pathlib import Path
r=Path(__file__).resolve().parents[1];p=r/'dist/index.html';h=p.read_text()
h,n=re.subn(r'      <section id="view-settings"[\s\S]*?(?=     </main>)',lambda _:(r/'settings-view.html').read_text(),h);assert n==1
# These legacy handlers pretended to enable unavailable notifications and did not persist preferences.
h,n=re.subn(r"  language\.addEventListener\('change',[\s\S]*?(?=  /\* VNTT_ENHANCEMENTS_START \*/)",'',h);assert n in [0,1]
style='<style id="experience-styles">\n'+(r/'experience.css').read_text()+'</style>'
if 'id="experience-styles"' in h:h,n=re.subn(r'<style id="experience-styles">[\s\S]*?</style>',lambda _:style,h);assert n==1
else:assert h.count('</head>')==1;h=h.replace('</head>',style+'\n</head>')
h=h.replace('Dữ liệu bản đồ đang được bổ sung','Chưa có đường ranh lịch sử phù hợp')
# Core page scrolling also respects the system motion preference.
h=h.replace("behavior:'smooth'","behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'")
p.write_text(h)
print('Embedded persistent preferences, accessible shell and expert UI fixes.')
