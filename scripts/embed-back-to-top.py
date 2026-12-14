from pathlib import Path
import re
r=Path(__file__).resolve().parents[1];p=r/'dist/index.html';h=p.read_text()
for tag,key,filename,end in [('style','back-to-top-styles','back-to-top.css','</head>'),('script','back-to-top-runtime','back-to-top.js','</body>')]:
 block=f'<{tag} id="{key}">\n'+(r/filename).read_text()+f'\n</{tag}>'
 if f'id="{key}"' in h:h=re.sub(rf'<{tag} id="{key}">[\s\S]*?</{tag}>',lambda _:block,h)
 else:h=h.replace(end,block+'\n'+end)
p.write_text(h)
