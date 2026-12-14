// Identity headers are supplied by Sites dispatch, never accepted from request JSON.
export function createAPI(questions) {
 const bank=new Map(questions.map(q=>[q.id,q]));
 const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','Vary':'Cookie'}});
 const error=(message,status)=>json({error:message},status);
 function normalize(s){
  if(!s||typeof s.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(s.id)||!['practice','exam'].includes(s.mode)||!Array.isArray(s.ids)||!s.ids.length||s.ids.length>30||new Set(s.ids).size!==s.ids.length||!s.answers||typeof s.answers!=='object'||Array.isArray(s.answers)||!Number.isSafeInteger(s.startedAt)||!Number.isSafeInteger(s.finishedAt)||s.startedAt<0||s.finishedAt<s.startedAt||s.finishedAt>Date.now()+300000)throw Error('Lượt ôn không hợp lệ.');
  const answers={},grades=[];
  for(const id of s.ids){
   const q=bank.get(id);if(!q)throw Error('Câu hỏi không còn trong ngân hàng.');
   const a=s.answers[id];let right=0,units=1;
   if(a!==undefined){
    const obj=a&&typeof a==='object'&&!Array.isArray(a);
    if(q.type==='choice'){if(!Number.isInteger(a)||a<0||a>=q.options.length)throw Error('Đáp án không hợp lệ.');right=Number(a===q.answer);}
    else if(q.type==='order'){if(!Array.isArray(a)||a.length!==q.items.length||new Set(a).size!==a.length||!a.every(v=>q.items.some(i=>i.id===v)))throw Error('Thứ tự không hợp lệ.');units=q.correctOrder.length;right=q.correctOrder.filter((v,i)=>v===a[i]).length;}
    else if(q.type==='truefalse'){if(!obj||!Object.entries(a).every(([k,v])=>/^(0|[1-9][0-9]*)$/.test(k)&&Number(k)<q.statements.length&&typeof v==='boolean'))throw Error('Nhận định không hợp lệ.');units=q.statements.length;right=q.statements.filter((v,i)=>a[i]===v.answer).length;}
    else if(q.type==='match'){if(!obj||!Object.entries(a).every(([k,v])=>q.pairs.some(p=>p.id===k)&&(v===''||q.pairs.some(p=>p.id===v))))throw Error('Cặp ghép không hợp lệ.');units=q.pairs.length;right=q.pairs.filter(p=>a[p.id]===p.id).length;}
    else throw Error('Loại câu hỏi chưa được hỗ trợ.');
    answers[id]=a;
   }else units=q.type==='truefalse'?q.statements.length:q.type==='order'?q.correctOrder.length:q.type==='match'?q.pairs.length:1;
   grades.push({id,credit:right/units,full:right===units});
  }
  const result={id:s.id,mode:s.mode,startedAt:s.startedAt,finishedAt:s.finishedAt,ids:s.ids,answers};
  return {result,score:Math.round(grades.reduce((n,g)=>n+g.credit,0)/grades.length*100)/10,correct:grades.filter(g=>g.full).length,total:grades.length,grades};
 }
 return async function api(request,env){
  const u=new URL(request.url),user=request.headers.get('oai-authenticated-user-id');
  if(!user)return error('Hãy đăng nhập để xem và lưu kết quả.',401);
  if(u.pathname==='/api/me'&&request.method==='GET')return json({user:{email:request.headers.get('oai-authenticated-user-email')||'Tài khoản ChatGPT'}});
  if(u.pathname!=='/api/attempts')return error('Không tìm thấy API.',404);
  if(!env.DB)return error('Dịch vụ lưu kết quả chưa sẵn sàng. Kết quả trên máy vẫn được giữ.',503);
  if(request.method==='POST'){
   if(request.headers.get('Origin')!==u.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return error('Yêu cầu không hợp lệ.',403);
   if(Number(request.headers.get('Content-Length')||0)>65536)return error('Dữ liệu vượt giới hạn.',413);
   let body;try{const reader=request.body.getReader();let chunks=[],size=0;while(true){let {done,value}=await reader.read();if(done)break;size+=value.length;if(size>65536){await reader.cancel();return error('Dữ liệu vượt giới hạn.',413);}chunks.push(value);}const bytes=new Uint8Array(size);let i=0;for(const c of chunks){bytes.set(c,i);i+=c.length;}body=JSON.parse(new TextDecoder().decode(bytes));}catch{return error('Không đọc được dữ liệu.',400);}
   let value;try{value=normalize(body);}catch(e){return error(e.message,400);}
   const payload=JSON.stringify(value.result);
   try{
    await env.DB.batch([
     env.DB.prepare('INSERT INTO learners (user_id, created_at) VALUES (?, ?) ON CONFLICT(user_id) DO NOTHING').bind(user,Date.now()),
     env.DB.prepare('INSERT INTO attempts (user_id, attempt_id, mode, finished_at, score, correct, total, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, attempt_id) DO NOTHING').bind(user,value.result.id,value.result.mode,value.result.finishedAt,value.score,value.correct,value.total,payload)
    ]);
    const row=await env.DB.prepare('SELECT payload, score, correct, total FROM attempts WHERE user_id = ? AND attempt_id = ?').bind(user,value.result.id).first();
    if(row.payload!==payload)return error('Lượt có cùng mã đã được lưu với nội dung khác. Bản trên máy vẫn còn.',409);
    return json({saved:true,id:value.result.id,score:row.score,correct:row.correct,total:row.total});
   }catch{return error('Chưa lưu được lên tài khoản. Hãy thử lại; dữ liệu trên máy vẫn còn.',503);}
  }
  if(request.method==='GET'){
   const offset=Number(u.searchParams.get('offset')||0);if(!Number.isSafeInteger(offset)||offset<0||offset>100000)return error('Trang không hợp lệ.',400);
   try{const rows=await env.DB.prepare('SELECT attempt_id, mode, finished_at, score, correct, total, payload FROM attempts WHERE user_id = ? ORDER BY finished_at DESC, attempt_id DESC LIMIT 21 OFFSET ?').bind(user,offset).all();const items=rows.results.slice(0,20).map(r=>({id:r.attempt_id,mode:r.mode,finishedAt:r.finished_at,score:r.score,correct:r.correct,total:r.total,session:JSON.parse(r.payload)}));return json({items,nextOffset:rows.results.length>20?offset+20:null});}catch{return error('Chưa tải được lịch sử. Bạn vẫn có thể ôn trên máy.',503);}
  }
  return error('Phương thức không hỗ trợ.',405);
 };
}
