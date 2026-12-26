const fs=require('node:fs'), path=require('node:path'), {spawn}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const base=[__dirname,path.join(__dirname,'AAU'),path.dirname(__dirname)].find(p=>fs.existsSync(path.join(p,'backend/main.py'))&&fs.existsSync(path.join(p,'frontend/package.json')));
let api, web, closing=false;
function stop(error){
 if(closing)return;
 closing=true;
 if(error)console.error(error.message);
 if(api && api.exitCode===null)api.kill();
 if(web)web.close();
 setTimeout(()=>process.exit(error?1:0),600);
}
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>stop());
process.on('exit',()=>{if(api&&api.exitCode===null)api.kill()});
async function check(port){
 const backend=port===8000;
 let res;
 try{res=await fetch(backend?'http://127.0.0.1:8000/openapi.json':'http://localhost:5173/',{redirect:'manual',signal:AbortSignal.timeout(2200)})}
 catch(e){if(e.cause?.code==='ECONNREFUSED')return false;throw Error('Check port '+port+' (no response).')}
 const body=await res.text();
 if(!res.ok || !(backend? /"title"\s*:\s*"AAU-BioPass API"/.test(body):body.includes('<title>AAU-BioPass</title>')))throw Error('Another app uses port '+port+'. Close it and retry.');
 console.log('AAU-BioPass verified on '+port);
 return true;
}
async function start(){
 if(!base)throw Error('Place both launch files inside AAU beside backend and frontend.');
 const front=path.join(base,'frontend'), back=path.join(base,'backend');
 const active=await check(5173);
 if(!await check(8000)){
  const python=path.join(back,'.venv/Scripts/python.exe');
  if(!fs.existsSync(python))throw Error('Missing '+python);
  const env={...process.env};
  if(!fs.existsSync(path.join(back,'.env'))){
   env.DATABASE_URL ||= 'mysql+pymysql://root@127.0.0.1:3306/aau_biopass';
   env.JWT_SECRET_KEY ||= require('node:crypto').randomBytes(32).toString('hex');
  }
  api=spawn(python,['-m','uvicorn','main:app','--host','127.0.0.1','--port','8000'],{cwd:back,env,windowsHide:true,stdio:'inherit'});
  api.on('error',stop);
  api.on('exit',()=>stop(Error('Backend stopped. Check XAMPP MySQL and database settings.')));
  for(let n=0;!await check(8000);n++){if(n>80)throw Error('Backend startup timed out');await wait(300)}
 }
 if(!active){
  process.chdir(front);
  const vite=await import(pathToFileURL(path.join(front,'node_modules/vite/dist/node/index.js')).href);
  web=await vite.createServer({root:front,server:{host:'localhost',port:5173,strictPort:true}});
  await web.listen();
  if(!await check(5173))throw Error('Frontend unavailable');
 }
 console.log('BIOPASS_READY http://localhost:5173/');
 setInterval(()=>{},60000);
}
start().catch(stop);
