const http=require('http'),fs=require('fs'),p=require('path'),crypto=require('crypto');
const root=p.resolve(__dirname,'..'),port=Number(process.env.RT_PREVIEW_PORT||8785);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ttf':'font/ttf'};
function json(res,status,value){res.writeHead(status,{'Content-Type':types['.json'],'Cache-Control':'no-store'});res.end(JSON.stringify(value));}
async function body(req){let bytes=0,chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>32e6)throw Error('File exceeds 32 MB');chunks.push(chunk);}return JSON.parse(Buffer.concat(chunks).toString());}
http.createServer(async(req,res)=>{try{
 const host=req.headers.host;if(host!=='127.0.0.1:'+port&&host!=='localhost:'+port){res.writeHead(403);return res.end();}
 const url=new URL(req.url,'http://'+host);
 if(req.method==='POST'){
  if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json'){return json(res,403,{error:'Same-origin editor required'});}
  const data=await body(req);
  if(url.pathname==='/__editor/projects'){
   if(!Array.isArray(data)||!data.length)throw Error('At least one project is required');const seen=new Set();
   for(const item of data){if(!item.key||!item.title||!item.cover||seen.has(item.key))throw Error('Every project needs a unique key, title and cover');seen.add(item.key);for(const image of [item.cover,item.tileCover,...(item.images||[])].filter(Boolean)){if(typeof image!=='string'||!/^((portfolio_assets_73|uploads)\/)[\w.\-/]+$/.test(image)||image.includes('..'))throw Error('Choose a local project image');}}
   const file=p.join(root,'projects.json'),history=p.join(__dirname,'editor-history');fs.mkdirSync(history,{recursive:true});fs.copyFileSync(file,p.join(history,Date.now()+'.json'),fs.constants.COPYFILE_EXCL);fs.writeFileSync(file,JSON.stringify(data,null,2));return json(res,200,{saved:true,count:data.length});
  }
  if(url.pathname==='/__editor/image'){
   const sharp=require('sharp');
   const bytes=Buffer.from(data.base64||'','base64'),meta=await sharp(bytes).metadata();if(!['jpeg','png','webp','avif'].includes(meta.format))throw Error('Choose JPG, PNG, WebP or AVIF');
   const id=crypto.randomUUID(),original=p.join(__dirname,'uploaded-originals');fs.mkdirSync(original,{recursive:true});fs.writeFileSync(p.join(original,id+'.'+meta.format),bytes,{flag:'wx'});
   const dir=p.join(root,'uploads');fs.mkdirSync(dir,{recursive:true});const name=id+'.webp';await sharp(bytes).rotate().resize({width:1800,height:1800,fit:'inside',withoutEnlargement:true}).webp({quality:82}).toFile(p.join(dir,name));return json(res,200,{path:'uploads/'+name});
  }
  return json(res,404,{error:'Unknown editor action'});
 }
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
 const name=decodeURIComponent(url.pathname)==='/'?'index.html':decodeURIComponent(url.pathname).replace(/^\//,'');let file=p.resolve(root,name);if(!file.startsWith(root+p.sep)||name.split(/[\\/]/).some(part=>part.startsWith('.')||part==='node_modules')){res.writeHead(403);return res.end();}if(fs.existsSync(file)&&fs.statSync(file).isDirectory()){if(!url.pathname.endsWith('/')){res.writeHead(302,{Location:url.pathname+'/'+url.search});return res.end();}file=p.join(file,'index.html');}
 if(!fs.existsSync(file)){res.writeHead(404);return res.end('Not found');}
 res.writeHead(200,{'Content-Type':types[p.extname(file)]||'application/octet-stream','Cache-Control':file.includes(p.sep+'media'+p.sep)?'public,max-age=3600':'no-store'});if(req.method==='HEAD')return res.end();fs.createReadStream(file).pipe(res);
 }catch(e){json(res,400,{error:e.message});}}).listen(port,'127.0.0.1',()=>console.log('Preview http://127.0.0.1:'+port+' | Editor http://127.0.0.1:'+port+'/project-editor.html'));



