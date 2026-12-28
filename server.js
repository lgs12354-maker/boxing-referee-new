const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000,ADMIN=process.env.ADMIN_CODE||'';
if(!ADMIN){console.error('ADMIN_CODE environment variable is required.');process.exit(1)}
const FILE=process.env.DATA_FILE||path.join(__dirname,'state.json');let state={version:0,data:null};try{state=JSON.parse(fs.readFileSync(FILE,'utf8'))}catch{}
function equal(a,b){let x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)}
function reply(res,code,obj){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':'same-origin'});res.end(JSON.stringify(obj))}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'};
http.createServer((req,res)=>{let url=new URL(req.url,'http://localhost');if(url.pathname==='/api/state'){
 let admin=equal(req.headers['x-admin-code']||'',ADMIN);
 if(req.method==='GET')return reply(res,200,{...state,admin});
 if(req.method!=='PUT')return reply(res,405,{error:'지원하지 않는 요청'});
 if(!admin)return reply(res,403,{error:'관리자 비밀번호가 필요합니다.'});
 let body='';req.setEncoding('utf8');req.on('data',chunk=>{body+=chunk;if(body.length>2e6)req.destroy()});req.on('end',()=>{try{let x=JSON.parse(body);if(x.baseVersion!==state.version)return reply(res,409,{error:'다른 컴퓨터에서 먼저 수정했습니다. 새로고침 후 다시 수정하세요.'});if(!x.data||!(x.data.rings?['A','B'].every(k=>x.data.rings[k]&&Array.isArray(x.data.rings[k].refs)&&Array.isArray(x.data.rings[k].bouts)&&x.data.rings[k].refs.length<=100&&x.data.rings[k].bouts.length<=1000):Array.isArray(x.data.refs)&&Array.isArray(x.data.bouts)&&x.data.refs.length<=100&&x.data.bouts.length<=1000))return reply(res,400,{error:'자료 형식이 올바르지 않습니다.'});let next={version:state.version+1,data:x.data};fs.writeFileSync(FILE,JSON.stringify(next));state=next;reply(res,200,{version:state.version})}catch(e){reply(res,500,{error:'저장에 실패했습니다.'})}});return}
 let filename=url.pathname==='/'?'index.html':url.pathname.slice(1);let target=path.resolve(__dirname,'public',filename);if(!target.startsWith(path.resolve(__dirname,'public')+path.sep))return reply(res,403,{error:'접근 거부'});fs.readFile(target,(e,buf)=>{if(e){res.writeHead(404);return res.end('Not Found')}res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream'});res.end(buf)})
}).listen(PORT,()=>console.log('Boxing referee live server on port '+PORT));