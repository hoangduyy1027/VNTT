"""Bundle existing static content into a dependency-free Worker with authenticated APIs."""
from pathlib import Path
import json,base64,mimetypes,shutil
r=Path(__file__).resolve().parents[1];out=r/'dist/server';out.mkdir(exist_ok=True)
bank=json.loads((r/'review-bank.json').read_text())['questions']
assets={}
for p in (r/'dist/assets').rglob('*'):
 if p.is_file():assets['/assets/'+p.relative_to(r/'dist/assets').as_posix()]=[mimetypes.guess_type(p.name)[0] or 'application/octet-stream',base64.b64encode(p.read_bytes()).decode()]
code=(r/'worker/api.mjs').read_text().replace('export function createAPI','function createAPI')
code+='\nconst api=createAPI('+json.dumps(bank,ensure_ascii=False)+');\nconst HTML='+json.dumps((r/'dist/index.html').read_text(),ensure_ascii=False)+';\nconst ASSETS='+json.dumps(assets)+';\n'
code+='''export default {async fetch(request,env){const u=new URL(request.url);if(u.pathname.startsWith('/api/'))return api(request,env);if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});if(u.pathname==='/'||u.pathname==='/index.html')return new Response(request.method==='HEAD'?null:HTML,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}});const asset=ASSETS[u.pathname];if(asset){const bytes=Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0));return new Response(request.method==='HEAD'?null:bytes,{headers:{'Content-Type':asset[0],'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});}return new Response('Not found',{status:404});}};'''
(out/'index.js').write_text(code)
(r/'dist/.openai').mkdir(exist_ok=True);shutil.copyfile(r/'.openai/hosting.json',r/'dist/.openai/hosting.json')
shutil.copytree(r/'drizzle',r/'dist/drizzle',dirs_exist_ok=True)
print('Worker built; bytes:',len(code.encode()),'; assets:',len(assets))
