// Netlify server-side bridge. No keys in public HTML. No admin reset endpoint.
const actions=new Set(['previewLogin','init','deadline','resume','save1','save2','dashboard','consultAvailability','consultLookup','consultBook','consultAdmin','stageBegin','stagePart','stageCommit','batchLookup','batchSubmit']);
const writes=new Set(['save1','save2','consultBook','stageCommit','batchSubmit']);
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'};
const reply=(statusCode,body)=>({statusCode,headers,body:JSON.stringify(body)});
exports.handler=async(event)=>{
  if(event.httpMethod!=='POST')return reply(405,{ok:false,error:'Gunakan POST.'});
  let req;try{const raw=event.isBase64Encoded?Buffer.from(event.body||'','base64').toString('utf8'):event.body||'';if(Buffer.byteLength(raw)>1600000)return reply(413,{ok:false,error:'Bagian unggahan terlalu besar.'});req=JSON.parse(raw);}catch{return reply(400,{ok:false,error:'Permintaan tidak valid.'});}
  if(!req||!actions.has(req.action))return reply(400,{ok:false,error:'Aksi tidak tersedia.'});
  const url=process.env.SKM_APPS_SCRIPT_URL,secret=process.env.SKM_API_SECRET;
  if(!url||!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)||!secret)return reply(200,{ok:false,error:'Koneksi server belum dikonfigurasi oleh admin.'});
  try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret,action:req.action,payload:req.payload||{}}),redirect:'follow',signal:AbortSignal.timeout(50000)});if(!r.ok)throw Error('upstream');const d=await r.json();if(typeof d.ok!=='boolean')throw Error('invalid response');return reply(200,d);}catch{return reply(200,{ok:false,uncertain:writes.has(req.action),error:writes.has(req.action)?'Status penyimpanan belum terkonfirmasi. Muat ulang dan periksa progres sebelum mengulang.':'Server belum merespons. Silakan coba kembali.'});}
};
